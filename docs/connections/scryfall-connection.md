---
hide:
  - toc
---

# Scryfall Connection

This page covers how Innkeeper gets card data. `FetchCard` in `index.ts` is the function the rest of the bot calls, and it makes its web requests with Axios. For what happens to the result, see [Discord Connection](./discord-connection.md#how-does-embeds-build-the-reply).

## How Does the Search Work?

`FetchCard(query)` tries up to three Scryfall requests, stopping at the first that gives a card or a final answer. Each name is encoded for use in a web address before it is sent.

```mermaid
flowchart TB
    A[Exact search] -->|card found| Z[Return the card]
    A -->|Scryfall has no match| B[Fuzzy lookup]
    A -->|no response at all| U[Error: Scryfall could not be reached.]
    B -->|card found| Z
    B -->|no single match| C[Autocomplete suggestions]
    B -->|no response at all| U
    C -->|suggestions found| S["Error: Did you mean ...?"]
    C -->|none found| E[Error: Scryfall's own message]
    C -->|no response at all| U
```

| Step | Request | What it does |
| :--- | :--- | :--- |
| 1. Exact search | `/cards/search?q=!"<name>"` | The `!` and the quotation marks tell Scryfall to match the exact card name. Returns the first card in the results. |
| 2. Fuzzy lookup | `/cards/named?fuzzy=<name>` | Accepts small typos, such as `Snapcaster Mge`. Scryfall returns an error if the name is too vague to match one card. |
| 3. Suggestions | `/cards/autocomplete?q=<name>` | Returns card names that start like the text. The bot uses the first 5 and replies `No exact match for "<name>". Did you mean: ...?` |

If every step finds nothing, the bot replies with Scryfall's own error text (`details`), or `No cards found.` when Scryfall gave none.

## Which Card Fields Does the Bot Use?

| Scryfall field | Used for |
| :--- | :--- |
| `image_uris.border_crop` | The image of a one-sided card. |
| `card_faces[0]` and `card_faces[1]` (`image_uris.border_crop`) | The two images of a two-sided card. |
| `prices.usd` and `prices.usd_foil` | The regular and foil prices. |
| `purchase_uris.tcgplayer` | The link attached to each price. |

## What Can Go Wrong?

| Situation | What happens |
| :--- | :--- |
| Name is slightly misspelled | The fuzzy lookup finds the card and the bot replies as normal. |
| Name matches several cards | The bot replies with up to 5 suggested names. |
| No card is close to that name | The bot replies with Scryfall's error text, or `No cards found.` |
| Scryfall cannot be reached (for example, no network) | A request that gets no response from Scryfall ends the search at once. The bot replies `Scryfall could not be reached.` |

Note: one case is not covered. If a card has no top-level image and does not have two faces with images, `Embeds` fails with a programming error. `LookupEmbeds` catches it and puts the raw error text in the reply as a note. I did not test this and no such card was observed. It is listed in [Future Development](../planning/future-development.md).
