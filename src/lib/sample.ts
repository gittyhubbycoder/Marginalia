import type { Brief } from "../types";

export const SAMPLE_POEM = `I met a traveller from an antique land,
Who said: "Two vast and trunkless legs of stone
Stand in the desert. Near them, on the sand,
Half sunk, a shattered visage lies, whose frown,
And wrinkled lip, and sneer of cold command,
Tell that its sculptor well those passions read
Which yet survive, stamped on these lifeless things,
The hand that mocked them, and the heart that fed;
And on the pedestal these words appear:
'My name is Ozymandias, King of Kings;
Look on my Works, ye Mighty, and despair!'
Nothing beside remains. Round the decay
Of that colossal Wreck, boundless and bare,
The lone and level sands stretch far away."`;

export const SAMPLE_BRIEF: Partial<Brief> = {
  title: "Ozymandias",
  author: "Percy Bysshe Shelley",
  poem: SAMPLE_POEM,
  focus: "Focus on irony, imagery of decay, and how sound reinforces meaning.",
  techniques: ["Imagery", "Irony", "Alliteration", "Symbolism", "Enjambment"],
  level: "A-level / AP",
  density: 15,
};

export const SAMPLE_JSON = JSON.stringify(
  {
    title: "Ozymandias",
    author: "Percy Bysshe Shelley",
    summary:
      "A speaker recounts meeting a traveller who describes a ruined statue in the desert. The broken face still shows the sneering arrogance of the ancient king Ozymandias, and the inscription on its pedestal boasts of his power. Yet nothing remains around it but empty sand, revealing how completely time erases even the mightiest rulers.",
    overview: {
      form: "Petrarchan-Shelleyan hybrid sonnet",
      speaker: "A frame narrator relaying a traveller's account",
      tone: "Ironic, sardonic, quietly contemplative",
      mood: "Desolate and humbling",
      rhymeScheme: "ABABACDCEDEFEF",
      meter: "Iambic pentameter, frequently disrupted for emphasis",
      context:
        "Written in 1817 amid fascination with Egyptian antiquities and Romantic distrust of tyranny and monarchy.",
    },
    themes: [
      { theme: "The fall of power", explanation: "Even the greatest empires and rulers are temporary; the statue is reduced to ruins." },
      { theme: "Hubris", explanation: "Ozymandias's boastful inscription is ironically undermined by the desolation surrounding it." },
      { theme: "Art versus time", explanation: "The sculptor's skill outlives the king, yet art too eventually decays." },
    ],
    keyIdeas: [
      { idea: "Nothing lasts forever", explanation: "The poem sets a grand claim against an empty landscape to show time's indifference." },
      { idea: "Art can preserve truth about tyranny", explanation: "The sculptor captured the king's cruelty so accurately that it outlasts his empire." },
    ],
    interestingQuotes: [
      { quote: "Look on my Works, ye Mighty, and despair!", why: "A command that becomes hollow irony once we see the ruined 'Works'." },
      { quote: "Nothing beside remains.", why: "A blunt, end-stopped line that deflates the preceding boast." },
      { quote: "The lone and level sands stretch far away.", why: "The final image of emptiness, whose slow rhythm mimics the endless desert." },
    ],
    structure: [
      { label: "Lines 1-2", lines: "1-2", summary: "The framing device: the speaker introduces the traveller." },
      { label: "Lines 2-8", lines: "2-8", summary: "Description of the broken statue and what its face reveals about its ruler." },
      { label: "Lines 9-11", lines: "9-11", summary: "The inscription: Ozymandias's proud boast." },
      { label: "Lines 12-14", lines: "12-14", summary: "The volta: the barren landscape undercuts the boast." },
    ],
    questions: [
      "How does the layered narration (speaker → traveller → inscription) affect our trust in the king's words?",
      "Is the poem's real target Ozymandias, or the idea of power itself?",
      "In what ways does the sculptor ultimately 'win' against Ozymandias?",
    ],
    glossary: [
      { term: "visage", meaning: "A person's face, especially as an expression." },
      { term: "trunkless", meaning: "Without a torso – only the legs remain." },
      { term: "colossal", meaning: "Extremely large, immense." },
    ],
    annotations: [
      { quote: "I met a traveller from an antique land", technique: "Frame narrative", category: "structure", explanation: "The poem begins with a second-hand account, distancing us from the events.", effect: "The distance mirrors the historical distance between the present and the lost empire." },
      { quote: "antique land", technique: "Archaic diction", category: "diction", explanation: "'Antique' implies great age and a remote, vanished civilisation.", effect: "Creates a sense of deep time before we even reach the statue." },
      { quote: "Two vast and trunkless legs of stone", technique: "Fragmented imagery", category: "imagery", explanation: "The statue is reduced to disembodied legs, a visual image of incompleteness.", effect: "The immense size ('vast') is undermined by the missing body, hinting at decline." },
      { quote: "Half sunk, a shattered visage lies", technique: "Sibilance & imagery", category: "sound", explanation: "Repeated 's' and 'sh' sounds create a hushed, sliding effect, while 'sunk' and 'shattered' emphasise ruin.", effect: "The sounds evoke sand slowly swallowing the face." },
      { quote: "sneer of cold command", technique: "Alliteration", category: "sound", explanation: "The hard 'c' sounds are harsh and clipped, matching the king's contempt.", effect: "We hear the tyrant's arrogance even in the broken face." },
      { quote: "Tell that its sculptor well those passions read", technique: "Inverted syntax", category: "structure", explanation: "Unusual word order delays the verb and puts the sculptor's skill in focus.", effect: "Draws attention to the artist as a quiet counterpoint to the king." },
      { quote: "The hand that mocked them, and the heart that fed", technique: "Synecdoche", category: "figurative", explanation: "'Hand' stands for the sculptor and 'heart' for the king, or vice-versa; the ambiguity is deliberate.", effect: "The parallel structure links artist and ruler, suggesting art both mocks and records power." },
      { quote: "My name is Ozymandias, King of Kings", technique: "Hubris / grandiose titles", category: "theme", explanation: "The repetition of 'king' inflates his status to a god-like level.", effect: "Sets up the ironic fall that follows." },
      { quote: "Look on my Works, ye Mighty, and despair!", technique: "Dramatic irony", category: "figurative", explanation: "The imperative commands rivals to despair, but readers know all that remains is ruin.", effect: "The boast now reads as a warning to the powerful that all power fades." },
      { quote: "Nothing beside remains.", technique: "End-stopped line / caesura", category: "structure", explanation: "A short, blunt declarative statement with a full stop and a break mid-line.", effect: "The abrupt halt is the volta, instantly deflating the boast." },
      { quote: "colossal Wreck", technique: "Juxtaposition / oxymoron", category: "figurative", explanation: "'Colossal' suggests grandeur while 'Wreck' suggests ruin; the capitalised 'Wreck' mirrors the capitalised 'Works'.", effect: "Grandeur and decay become one image." },
      { quote: "boundless and bare", technique: "Alliteration", category: "sound", explanation: "The repeated 'b' creates a heavy, final rhythm.", effect: "Emphasises the emptiness of the landscape." },
      { quote: "The lone and level sands stretch far away", technique: "Symbolism & sibilance", category: "symbolism", explanation: "The sands symbolise time and nature's power to erase human achievement; the 'l' and 's' sounds slow the line down.", effect: "The long final line stretches to the horizon, leaving the reader with infinite emptiness." },
    ],
  },
  null,
  2,
);
