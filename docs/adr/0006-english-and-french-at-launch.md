# 0006. English and French at launch

- Status: Accepted
- Date: 2026-11-26
- Deciders: Akumbom Wesley

## Context
Cameroon is bilingual. Common Ground welcomes English, Pidgin and French speakers. The original podcast plan said "English only".

## Decision
All public screens and outbound messages are available in English and French from launch. Pidgin is welcome in free-text answers and at gatherings, but it isn't a UI language.

## Consequences
- All UI text goes in message catalogues. Public content authored by the team has `_en` and `_fr` fields, and admin flags missing translations.
- Consent texts and message templates are versioned per language.
- Every new form or message costs translation effort.
- Design must handle French text running about 15 to 25% longer than English (see 0008).
