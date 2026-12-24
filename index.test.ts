import assert from 'assert'
import { EmbedBuilder } from 'discord.js'
import {
    CardQueries,
    EMBED_CAP_MESSAGE,
    Embeds,
    FetchCard,
    HandleCardCommand,
    HandleMessageCreate,
    LookupEmbeds,
    MAX_EMBEDS,
    SCRYFALL_UNREACHABLE,
} from './index'
import sinon from 'sinon'
import axios from 'axios'

const image = 'https://cards.scryfall.io/abc.jpg'
const backImage = 'https://cards.scryfall.io/def.jpg'
const shop = 'https://www.tcgplayer.com/abc'

function oneSidedCard(overrides: any = {}) {
    return {
        name: 'Snapcaster Mage',
        image_uris: { border_crop: image },
        prices: {},
        purchase_uris: { tcgplayer: shop },
        ...overrides,
    }
}

function twoSidedCard() {
    return {
        name: 'Delver of Secrets',
        card_faces: [
            { image_uris: { border_crop: image } },
            { image_uris: { border_crop: backImage } },
        ],
        prices: {},
    }
}

function scryfallMiss(details = 'No cards found.') {
    return { response: { data: { details } } }
}

function fakeMessage(content: string, bot = false) {
    return {
        content,
        author: { bot },
        channel: { sendTyping: sinon.stub().resolves() },
        reply: sinon.stub().resolves(),
    }
}

describe('queries', () => {
    it('reads every hash pair and trims the name', () => {
        assert.deepEqual(CardQueries('see # Snapcaster Mage # and #Lightning Bolt#'), ['Snapcaster Mage', 'Lightning Bolt'])
    })

    it('ignores empty pairs and messages with no request', () => {
        assert.deepEqual(CardQueries('hello ## world'), [])
        assert.deepEqual(CardQueries('no card here'), [])
    })
})

describe('fetch', () => {
    it('retrieve', async () => {
        const get = sinon.stub(axios, 'get').resolves({ data: { data: [{ name: 'Snapcaster Mage' }] } })
        const card = await FetchCard('Snapcaster Mage')
        assert.deepEqual(get.firstCall.args, ['https://api.scryfall.com/cards/search?q=' + encodeURIComponent('!"Snapcaster Mage"')])
        assert.deepEqual(card.name, 'Snapcaster Mage')
    })

    it('fuzzy', async () => {
        const get = sinon.stub(axios, 'get')
        get.onFirstCall().rejects(scryfallMiss())
        get.onSecondCall().resolves({ data: oneSidedCard() })
        const card = await FetchCard('Snapcaster Mge')
        assert.equal(get.secondCall.args[0], 'https://api.scryfall.com/cards/named?fuzzy=' + encodeURIComponent('Snapcaster Mge'))
        assert.equal(card.name, 'Snapcaster Mage')
    })

    it('suggestions', async () => {
        const get = sinon.stub(axios, 'get')
        get.onFirstCall().rejects(scryfallMiss())
        get.onSecondCall().rejects(scryfallMiss('Too many cards match ambiguous name.'))
        get.onThirdCall().resolves({ data: { data: ['Lightning Bolt', 'Lightning Helix'] } })
        await assert.rejects(
            () => FetchCard('Lightning'),
            (error) => error === 'No exact match for "Lightning". Did you mean: Lightning Bolt, Lightning Helix?'
        )
    })

    it('error', async () => {
        const get = sinon.stub(axios, 'get')
        get.onFirstCall().rejects(scryfallMiss())
        get.onSecondCall().rejects(scryfallMiss())
        get.onThirdCall().resolves({ data: { data: [] } })
        await assert.rejects(() => FetchCard('Not A Card'), (error) => error === 'No cards found.')
    })

    it('unreachable', async () => {
        sinon.stub(axios, 'get').rejects(new Error('network down'))
        await assert.rejects(() => FetchCard('Snapcaster Mage'), (error) => error === SCRYFALL_UNREACHABLE)
    })
})

describe('embeds', () => {
    it('one', () => {
        const embed = Embeds({ image_uris: { border_crop: image }, prices: {} })
        assert.deepEqual(embed, [new EmbedBuilder().setFields([]).setImage(image)])
    })

    it('two', () => {
        const embed = Embeds({ card_faces: [{ image_uris: { border_crop: image } }, { image_uris: { border_crop: backImage } }], prices: {} })
        assert.deepEqual(embed, [new EmbedBuilder().setFields([]).setImage(image), new EmbedBuilder().setImage(backImage)])
    })

    it('one_prices', () => {
        const embed = Embeds({ image_uris: { border_crop: image }, prices: { usd: 10 }, purchase_uris: { tcgplayer: shop } })
        assert.deepEqual(embed, [new EmbedBuilder().setImage(image).setFields({ inline: true, name: '$', value: `[10](${shop})` })])
    })

    it('foil_prices', () => {
        const embed = Embeds({ image_uris: { border_crop: image }, prices: { usd_foil: 20 }, purchase_uris: { tcgplayer: shop } })
        assert.deepEqual(embed, [new EmbedBuilder().setImage(image).setFields({ inline: true, name: '🌟', value: `[20](${shop})` })])
    })

    it('both_prices', () => {
        const embed = Embeds({ image_uris: { border_crop: image }, prices: { usd: 10, usd_foil: 20 }, purchase_uris: { tcgplayer: shop } })
        assert.deepEqual(embed, [new EmbedBuilder().setImage(image).setFields(
            { inline: true, name: '$', value: `[10](${shop})` },
            { inline: true, name: '🌟', value: `[20](${shop})` }
        )])
    })
})

describe('lookup', () => {
    it('collects embeds for several cards', async () => {
        const get = sinon.stub(axios, 'get')
        get.onFirstCall().resolves({ data: { data: [oneSidedCard()] } })
        get.onSecondCall().resolves({ data: { data: [oneSidedCard({ name: 'Lightning Bolt' })] } })
        const result = await LookupEmbeds(['Snapcaster Mage', 'Lightning Bolt'])
        assert.equal(result.embeds.length, 2)
        assert.deepEqual(result.notes, [])
    })

    it('stops at the Discord embed cap', async () => {
        sinon.stub(axios, 'get').resolves({ data: { data: [twoSidedCard()] } })
        const queries = Array.from({ length: 6 }, (_, index) => `Card ${index}`)
        const result = await LookupEmbeds(queries)
        assert.equal(result.embeds.length, MAX_EMBEDS)
        assert.deepEqual(result.notes, [EMBED_CAP_MESSAGE])
    })

    it('records a miss beside a successful card', async () => {
        const get = sinon.stub(axios, 'get')
        get.onCall(0).resolves({ data: { data: [oneSidedCard()] } })
        get.onCall(1).rejects(scryfallMiss())
        get.onCall(2).rejects(scryfallMiss())
        get.onCall(3).resolves({ data: { data: [] } })
        const result = await LookupEmbeds(['Snapcaster Mage', 'Not A Card'])
        assert.equal(result.embeds.length, 1)
        assert.deepEqual(result.notes, ['Not A Card: No cards found.'])
    })
})

describe('messageCreate', () => {
    it('ignores messages from bots and messages with no card request', async () => {
        const botMessage = fakeMessage('#Snapcaster Mage#', true)
        const plainMessage = fakeMessage('hello')
        await HandleMessageCreate(botMessage)
        await HandleMessageCreate(plainMessage)
        assert.equal(botMessage.reply.called, false)
        assert.equal(plainMessage.reply.called, false)
    })

    it('replies with card embeds', async () => {
        sinon.stub(axios, 'get').resolves({ data: { data: [oneSidedCard({ prices: { usd: 10, usd_foil: 20 } })] } })
        const message = fakeMessage('#Snapcaster Mage#')
        await HandleMessageCreate(message)
        assert.equal(message.channel.sendTyping.calledOnce, true)
        assert.equal(message.reply.calledOnce, true)
        assert.equal(message.reply.firstCall.args[0].embeds.length, 1)
    })

    it('replies with every requested card', async () => {
        const get = sinon.stub(axios, 'get')
        get.onFirstCall().resolves({ data: { data: [oneSidedCard()] } })
        get.onSecondCall().resolves({ data: { data: [oneSidedCard({ name: 'Lightning Bolt' })] } })
        const message = fakeMessage('#Snapcaster Mage# #Lightning Bolt#')
        await HandleMessageCreate(message)
        assert.equal(message.reply.firstCall.args[0].embeds.length, 2)
    })

    it('keeps successful cards and notes the ones that failed', async () => {
        const get = sinon.stub(axios, 'get')
        get.onCall(0).resolves({ data: { data: [oneSidedCard()] } })
        get.onCall(1).rejects(scryfallMiss())
        get.onCall(2).rejects(scryfallMiss())
        get.onCall(3).resolves({ data: { data: [] } })
        const message = fakeMessage('#Snapcaster Mage# #Not A Card#')
        await HandleMessageCreate(message)
        assert.equal(message.reply.firstCall.args[0].embeds.length, 1)
        assert.equal(message.reply.firstCall.args[0].content, 'Not A Card: No cards found.')
    })

    it('replies with the Scryfall error text', async () => {
        const get = sinon.stub(axios, 'get')
        get.onFirstCall().rejects(scryfallMiss())
        get.onSecondCall().rejects(scryfallMiss())
        get.onThirdCall().resolves({ data: { data: [] } })
        const message = fakeMessage('#Not A Card#')
        await HandleMessageCreate(message)
        assert.deepEqual(message.reply.firstCall.args, ['No cards found.'])
    })

    it('replies when Scryfall cannot be reached', async () => {
        sinon.stub(axios, 'get').rejects(new Error('network down'))
        const message = fakeMessage('#Snapcaster Mage#')
        await HandleMessageCreate(message)
        assert.deepEqual(message.reply.firstCall.args, [SCRYFALL_UNREACHABLE])
    })
})

describe('slash command', () => {
    it('replies with the requested card', async () => {
        sinon.stub(axios, 'get').resolves({ data: { data: [oneSidedCard()] } })
        const interaction = {
            options: { getString: sinon.stub().returns('Snapcaster Mage') },
            deferReply: sinon.stub().resolves(),
            editReply: sinon.stub().resolves(),
        }
        await HandleCardCommand(interaction)
        assert.equal(interaction.deferReply.calledOnce, true)
        assert.equal(interaction.editReply.firstCall.args[0].embeds.length, 1)
    })

    it('replies with a lookup error', async () => {
        sinon.stub(axios, 'get').rejects(new Error('network down'))
        const interaction = {
            options: { getString: sinon.stub().returns('Snapcaster Mage') },
            deferReply: sinon.stub().resolves(),
            editReply: sinon.stub().resolves(),
        }
        await HandleCardCommand(interaction)
        assert.deepEqual(interaction.editReply.firstCall.args, [SCRYFALL_UNREACHABLE])
    })
})

afterEach(() => {
    sinon.restore()
})
