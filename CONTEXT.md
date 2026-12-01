# Lang Buddy

A personal web app for German speakers learning Russian (the language pair is fixed): vocabulary practice with audio, plus a reference of grammar rules and language curiosities.

## Language

### People

**Learner**:
A person who practises in the public frontend, identified only by an email address and owning their own progress.
_Avoid_: User, account, student

**Editor**:
A person who curates content (**Words**, **Articles**) in the Payload admin panel.
_Avoid_: Admin, user

### Vocabulary

**Word**:
A vocabulary entry — a single word or a fixed phrase such as "Guten Tag" — pairing a German meaning with its Russian equivalent.
_Avoid_: Vocab, term, entry, phrase (a phrase is still a **Word**)

**Stress mark**:
The acute accent marking the stressed vowel of a Russian word (соба́ка); every Russian form in the app carries it.
_Avoid_: Accent, ударение (fine in prose, but not as a field name)

**Transcription**:
A Latin-letter pronunciation guide for a **Word**'s Russian form, syllables separated by hyphens, the stressed syllable in capitals (sa-BA-ka).
_Avoid_: Pronunciation note, phonetics, IPA

**Hint**:
A short German disambiguation shown with the prompt when the same German or Russian form has several meanings ("Bank (Sitzmöbel)").
_Avoid_: Note, context

**Card**:
One quizzable direction of a **Word**, which has its own progress.
_Avoid_: Flashcard, question, item

**Recognition**:
The **Card** direction Russian → German: the **Learner** sees or hears the Russian and gives the German.

**Recall**:
The **Card** direction German → Russian: the **Learner** sees the German and produces the Russian.

### Reference

**Article**:
A piece of reference content about the Russian language, filed under exactly one **Category**.
_Avoid_: Note, rule, nitbit, tidbit, post, page

**Category**:
The kind of an **Article**: *Grammatik* (grammar rules), *Aussprache* (general pronunciation rules) or *Wissenswertes* (curiosities and tidbits).
_Avoid_: Type, tag, section

**Alphabet**:
The ordered list of all **Letters**, curated by an **Editor** and shown to **Learners** above the **Articles**.

**Letter**:
One Cyrillic letter, written as its uppercase and lowercase form ("Ж ж"), with its German equivalent: a sound, optionally with a note ("Sch (stimmhaft)"), or a name ("Härtezeichen").
_Avoid_: Character, Buchstabe (fine in the German UI, not as a term)

### Practice

**Review**:
One answered **Card**, which the **Learner** self-grades as either *knew it* or *didn't know it* after revealing the answer.
_Avoid_: Attempt, answer, try

**Due**:
A **Card** is due for a **Learner** when its scheduled review date has passed.

**New Card**:
A **Card** the **Learner** has never reviewed and that is eligible to be introduced.
_Avoid_: Unseen card, fresh card

**Quiz**:
A practice session of at most 20 **Cards** whose **Reviews** update each **Card**'s schedule; meant to be finished once started.
_Avoid_: Session, lesson, round

**Extra Practice**:
A practice session whose **Reviews** are recorded but never change any **Card**'s schedule.
_Avoid_: Free practice, cram mode, bonus round

## Relationships

- A **Learner** has their own progress; no progress is shared between **Learners**
- A **Learner** identifies once per device by entering their email; the device then remembers them (emails are compared case-insensitively; an unknown email creates a new **Learner**; signing out lets another **Learner** use the device)
- A **Word** has exactly one meaning; a form with several meanings becomes several **Words**, told apart by a **Hint**
- A **Word** always has a German form, a Russian form (with **Stress marks**) and a **Transcription**; audio, an example sentence and a **Hint** are optional
- All **Learners** practise the same pool of **Words**; a newly added **Word** yields **New Cards** for every **Learner**
- Editing a **Word** keeps all progress on its **Cards**; a change of meaning should be a new **Word** instead
- Deleting a **Word** deletes its **Cards** and all their **Reviews**
- A **Word** has exactly two **Cards**: one **Recognition**, one **Recall**
- Progress is tracked per **Learner** per **Card**, never per **Word**
- A **Review** belongs to exactly one **Learner** and one **Card**; a **Card**'s success rate is derived from its **Reviews**
- A **Learner** may run any number of **Quizzes** per day; each one draws from the **Cards** that are **Due** at its start
- A **Learner** has at most one unfinished **Quiz**; it can be ended early and is discarded at midnight Europe/Berlin
- A **Quiz** is filled with **Due** **Cards** first (lowest recall probability first), then with **New Cards** in the order their **Words** were added; the chosen **Cards** are then asked in random order, and a **Quiz** may hold fewer than 20
- A **Learner** is introduced to at most 10 **New Cards** per day (Europe/Berlin), across all **Quizzes**
- A **Word**'s **Recall** **Card** only becomes a **New Card** once its **Recognition** **Card** has been answered *knew it* at least once
- A **Quiz** or **Extra Practice** never contains both **Cards** of the same **Word**; a **Due** sibling waits for a later **Quiz**
- A **Card** answered *didn't know it* in a **Quiz** is asked exactly once more at the end of that **Quiz**, whatever the result; both are real **Reviews**
- Every **Review** in a **Quiz** takes effect immediately; ending a **Quiz** early keeps the **Reviews** given so far
- A **Quiz** loads all its **Cards** (including audio) when it starts, so a lost connection never interrupts it
- A **Review** counts as given when the **Learner** answers it, not when the server receives it; unsaved **Reviews** are retried automatically, and the end of a **Quiz** reports any still unsaved with a manual retry
- Unsaved **Reviews** survive closing the app and are sent on next open; a new **Quiz** only starts once all of them are saved; a **Review** the server rejects for good (e.g. its **Word** was deleted) is dropped
- A **Recall** prompt never shows the **Transcription** or offers audio, since both would reveal the answer; audio only ever plays when the **Learner** taps it
- **Extra Practice** has no length limit and can be ended at any time
- **Extra Practice** draws uniformly at random from **Cards** the **Learner** has already reviewed in a **Quiz** and that are not **Due** — practising **Due** **Cards** there would pre-empt the next **Quiz**; **New Cards** never appear in it
- In **Extra Practice** a **Card** reappears only after at least 10 other **Cards** have been shown
- A **Learner** sees only today's figures (Europe/Berlin): **Quizzes** completed, **Reviews** given, today's success rate, **Cards** still **Due**, and **New Cards** left today
- The success rate counts only **Quiz** **Reviews**; **Extra Practice** would inflate it
- An **Article** may be related to any number of **Words**; a **Card** shows links to its **Word**'s related **Articles** on the answer side
- General pronunciation rules live in **Articles** (*Aussprache*), never on individual **Words** — a **Word** only carries its **Transcription**
- There is exactly one **Alphabet**; the order of its **Letters** is the order **Learners** see
- An **Editor** is not automatically a **Learner** — practising requires a separate **Learner** identity

## Flagged ambiguities

- "user" was used for both the person practising and the person editing content — resolved: **Learner** (frontend, email-only, no password) and **Editor** (admin panel, Payload auth) are distinct concepts.
- "grammar rules", "nitbits" and "pronunciation rules" were used for reference content — resolved: all are **Articles**, distinguished by **Category**.
- Access control is out of scope: a reverse proxy in front of the app decides who can reach it. A **Learner** email is an identifier, not a credential.

## Example dialogue

> **Dev:** "The **Learner** just answered the **Recognition** **Card** for «соба́ка» wrong — does the **Recall** **Card** show up later in this **Quiz**?"
> **Domain expert:** "No. Siblings never share a **Quiz**. The **Recognition** **Card** gets its one re-ask at the end; if the **Recall** **Card** was **Due** too, it waits for the next **Quiz**."
> **Dev:** "And if they then drill it in **Extra Practice**?"
> **Domain expert:** "Only if it isn't **Due**. Those **Reviews** are recorded but never move its schedule, and they don't count towards the success rate."
