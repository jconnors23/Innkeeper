import { Client, EmbedBuilder, GatewayIntentBits, REST, Routes, SlashCommandBuilder } from 'discord.js';
import axios from 'axios';
require('dotenv').config();

export const MAX_EMBEDS = 10;
export const SCRYFALL_UNREACHABLE = 'Scryfall could not be reached.';
export const EMBED_CAP_MESSAGE = 'Discord allows 10 embeds per message, so some cards were skipped.';

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ] // bot requirements
})

const cardCommand = new SlashCommandBuilder()
    .setName('card')
    .setDescription('Look up a Magic: The Gathering card on Scryfall')
    .addStringOption(option =>
        option.setName('name').setDescription('Card name').setRequired(true)
    );

client.on('ready', async () => {   // when bot is ready, listening to user tags 
    console.log(client.user?.tag)
    try {
        if (client.application?.id && process.env.discord_token) {
            await RegisterCommands(process.env.discord_token, client.application.id);
        }
    } catch (error) {
        console.log(error)
    }
})

export function CardQueries(content: string): string[] {
    return Array.from(content.matchAll(/#(.*?)#/gi))
        .map(match => match[1].trim())
        .filter(query => query.length > 0);
}

function ScryfallDetails(error: any): string | undefined {
    return error?.response?.data?.details;
}

function IsUnreachable(error: any): boolean {
    return !error?.response;
}

async function FetchExactCard(query: string): Promise<any> {
    const response = await axios.get('https://api.scryfall.com/cards/search?q=' + encodeURIComponent('!"' + query + '"'));
    return response.data.data[0];
}

async function FetchFuzzyCard(query: string): Promise<any> {
    const response = await axios.get('https://api.scryfall.com/cards/named?fuzzy=' + encodeURIComponent(query));
    return response.data;
}

async function FetchSuggestions(query: string): Promise<string[]> {
    const response = await axios.get('https://api.scryfall.com/cards/autocomplete?q=' + encodeURIComponent(query));
    return (response.data.data || []).slice(0, 5);
}

export async function FetchCard(query: string): Promise <any> {
    try {
        return await FetchExactCard(query);
    } catch (exactError: any) {
        if (IsUnreachable(exactError)) {
            throw SCRYFALL_UNREACHABLE;
        }
        try {
            return await FetchFuzzyCard(query);
        } catch (fuzzyError: any) {
            if (IsUnreachable(fuzzyError)) {
                throw SCRYFALL_UNREACHABLE;
            }
            try {
                const suggestions = await FetchSuggestions(query);
                if (suggestions.length > 0) {
                    throw `No exact match for "${query}". Did you mean: ${suggestions.join(', ')}?`;
                }
            } catch (suggestionError: any) {
                if (typeof suggestionError === 'string') {
                    throw suggestionError;
                }
                if (IsUnreachable(suggestionError)) {
                    throw SCRYFALL_UNREACHABLE;
                }
            }
            throw ScryfallDetails(fuzzyError) || ScryfallDetails(exactError) || 'No cards found.';
        }
    }
}

export async function LookupEmbeds(queries: string[]): Promise<{ embeds: EmbedBuilder[], notes: string[] }> {
    const embeds: EmbedBuilder[] = [];
    const notes: string[] = [];
    for (const query of queries) {
        if (embeds.length >= MAX_EMBEDS) {
            notes.push(EMBED_CAP_MESSAGE);
            break;
        }
        try {
            const card = await FetchCard(query);
            const cardEmbeds = Embeds(card);
            if (embeds.length + cardEmbeds.length > MAX_EMBEDS) {
                notes.push(EMBED_CAP_MESSAGE);
                break;
            }
            embeds.push(...cardEmbeds);
        } catch (error: any) {
            notes.push(queries.length == 1 ? String(error) : `${query}: ${error}`);
        }
    }
    return { embeds, notes };
}

export async function HandleMessageCreate(message: any) {
    try {
        if (message.author?.bot) { return }
        const queries = CardQueries(message.content || '');
        /*  regex, looking for '# #' notation which signals user request */
        if (queries.length == 0) { return }
        if (message.channel && 'sendTyping' in message.channel) {
            await message.channel.sendTyping();
        }
        const result = await LookupEmbeds(queries);
        if (result.embeds.length > 0) {
            const payload: any = { embeds: result.embeds };
            if (result.notes.length > 0) {
                payload.content = result.notes.join('\n');
            }
            await message.reply(payload); // outputing field with card price & image
            return;
        }
        await message.reply(result.notes.join('\n'));
    } catch (error) {
        console.log(error)
    }
}

export async function HandleCardCommand(interaction: any) {
    const name = interaction.options.getString('name', true);
    await interaction.deferReply();
    const result = await LookupEmbeds([name]);
    if (result.embeds.length > 0) {
        const payload: any = { embeds: result.embeds };
        if (result.notes.length > 0) {
            payload.content = result.notes.join('\n');
        }
        await interaction.editReply(payload);
        return;
    }
    await interaction.editReply(result.notes.join('\n'));
}

export async function RegisterCommands(token: string, clientId: string) {
    const rest = new REST({ version: '10' }).setToken(token);
    await rest.put(Routes.applicationCommands(clientId), { body: [cardCommand.toJSON()] });
}

client.on('messageCreate', HandleMessageCreate)

client.on('interactionCreate', async (interaction) => {
    try {
        if (!interaction.isChatInputCommand() || interaction.commandName !== 'card') { return }
        await HandleCardCommand(interaction);
    } catch (error) {
        console.log(error)
    }
})

export function Embeds(card: any) {
    const cardimages: string[] = [];
    if (card.image_uris) {
        cardimages.push(card.image_uris.border_crop);
    } else {
        cardimages.push(card.card_faces![0].image_uris!.border_crop, card.card_faces![1].image_uris!.border_crop); // logic for double sided cards
    }
    const fields = [new EmbedBuilder().setFields([
        {
            name: '$',
            value: card.prices.usd,
            inline: true
        }, {
            name: '🌟',
            value: card.prices.usd_foil,
            inline: true
        }].filter(field => field.value).map((field) => { // filter null prices   
            field.value = `[${field.value}](${card.purchase_uris.tcgplayer})` // template literal
            return field
        }))]
    if (cardimages[0]) {
        fields[0].setImage(cardimages[0])
    }
    if (cardimages[1]) {
        fields.push(new EmbedBuilder().setImage(cardimages[1]))
    }
    return fields; 
}

if (require.main === module) {
    client.login(process.env.discord_token) 
}
