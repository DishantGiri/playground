export type JokeFeedSource = "dadjoke" | "official" | "curated";

export type JokeProvider = "icanhazdadjoke" | "official-joke-api" | "curated";

export interface NormalizedJoke {
  id: string;
  setup: string;
  punchline: string | null;
  category: string;
  source: JokeProvider;
}

export interface JokeBatchResponse {
  jokes: NormalizedJoke[];
  source: JokeFeedSource;
  provider: JokeProvider;
  fallback: boolean;
}

interface RawOfficialJoke {
  id?: string | number;
  type?: string;
  setup?: string;
  punchline?: string;
}

interface RawIcanHazDadJoke {
  id?: string;
  joke?: string;
}

const OFFICIAL_CATEGORY_MAP: Record<string, string> = {
  programming: "TECH",
  dad: "DAD",
  "knock-knock": "KNOCK-KNOCK",
  general: "GENERAL",
};

const DAD_JOKE_USER_AGENT = "BoredGamePlatform (https://boardgames.work.gd)";

export const CURATED_DAD_JOKES: NormalizedJoke[] = [
  { id: "curated-1", setup: "Why do programmers prefer dark mode?", punchline: "Because light attracts bugs!", category: "TECH", source: "curated" },
  { id: "curated-2", setup: "Why don't skeletons fight each other?", punchline: "They don't have the guts!", category: "DAD", source: "curated" },
  { id: "curated-3", setup: "What do you call a fake noodle?", punchline: "An impasta!", category: "PUN", source: "curated" },
  { id: "curated-4", setup: "How does a penguin build its house?", punchline: "Igloos it together!", category: "DAD", source: "curated" },
  { id: "curated-5", setup: "Why was the math book sad?", punchline: "Because it had too many problems!", category: "SCIENCE", source: "curated" },
  { id: "curated-6", setup: "Why do cows have hooves instead of feet?", punchline: "Because they lactose!", category: "PUN", source: "curated" },
  { id: "curated-7", setup: "There are 10 types of people in the world...", punchline: "Those who understand binary, and those who don't!", category: "TECH", source: "curated" },
  { id: "curated-8", setup: "Why did the scarecrow win an award?", punchline: "Because he was outstanding in his field!", category: "DAD", source: "curated" },
  { id: "curated-9", setup: "Why do we tell actors to 'break a leg'?", punchline: "Because every play has a cast!", category: "PUN", source: "curated" },
  { id: "curated-10", setup: "Why can't you trust atoms?", punchline: "They make up everything!", category: "SCIENCE", source: "curated" },
  { id: "curated-11", setup: "What is a programmer's favorite hangout spot?", punchline: "Foo Bar!", category: "TECH", source: "curated" },
  { id: "curated-12", setup: "What did the ocean say to the beach?", punchline: "Nothing, it just waved!", category: "DAD", source: "curated" },
  { id: "curated-13", setup: "Why did the golfer bring two pairs of pants?", punchline: "In case he got a hole in one!", category: "DAD", source: "curated" },
  { id: "curated-14", setup: "How do you organize a space party?", punchline: "You planet!", category: "SCIENCE", source: "curated" },
  { id: "curated-15", setup: "What did one DNA strand say to the other?", punchline: "'Do these genes make me look fat?'", category: "SCIENCE", source: "curated" },
  { id: "curated-16", setup: "Why was the JavaScript developer sad?", punchline: "Because they didn't know how to 'null' their feelings!", category: "TECH", source: "curated" },
  { id: "curated-17", setup: "What do you call a factory that makes okay products?", punchline: "A satisfactory!", category: "PUN", source: "curated" },
  { id: "curated-18", setup: "Why did the coffee file a police report?", punchline: "It got mugged!", category: "DAD", source: "curated" },
  { id: "curated-19", setup: "What do you call cheese that isn't yours?", punchline: "Nacho cheese!", category: "PUN", source: "curated" },
  { id: "curated-20", setup: "Why did the computer keep freezing?", punchline: "It left its Windows open!", category: "TECH", source: "curated" },
  { id: "curated-21", setup: "How do trees access the internet?", punchline: "They log in!", category: "TECH", source: "curated" },
  { id: "curated-22", setup: "What do you call a sleeping dinosaur?", punchline: "A dino-snore!", category: "DAD", source: "curated" },
  { id: "curated-23", setup: "Why did the physics teacher break up with the biology teacher?", punchline: "There was no chemistry!", category: "SCIENCE", source: "curated" },
  { id: "curated-24", setup: "What did the zero say to the eight?", punchline: "'Nice belt!'", category: "PUN", source: "curated" },
  { id: "curated-25", setup: "Why was 6 afraid of 7?", punchline: "Because 7, 8, 9!", category: "DAD", source: "curated" },
  { id: "curated-26", setup: "A SQL query walks into a bar, walks up to two tables and asks...", punchline: "'Can I join you?'", category: "TECH", source: "curated" },
  { id: "curated-27", setup: "What do you call an alligator in a vest?", punchline: "An investigator!", category: "PUN", source: "curated" },
  { id: "curated-28", setup: "Why did the bicycle fall over?", punchline: "It was two-tired!", category: "DAD", source: "curated" },
  { id: "curated-29", setup: "How many tickles does it take to make an octopus laugh?", punchline: "Ten tickles!", category: "PUN", source: "curated" },
  { id: "curated-30", setup: "What did one wall say to the other wall?", punchline: "'I'll meet you at the corner!'", category: "DAD", source: "curated" },
  { id: "curated-31", setup: "Why do Python programmers have bad posture?", punchline: "Because they never use brackets to support their spine!", category: "TECH", source: "curated" },
  { id: "curated-32", setup: "What do you call a gamer who never loses?", punchline: "A console-ation prize!", category: "GAMING", source: "curated" },
  { id: "curated-33", setup: "Why did Mario break up with Princess Peach?", punchline: "Because she was always in another castle!", category: "GAMING", source: "curated" },
  { id: "curated-34", setup: "Why did the PowerPoint presentation cross the road?", punchline: "To get to the other slide!", category: "WORK", source: "curated" },
  { id: "curated-35", setup: "Why don't scientists trust stairs?", punchline: "Because they are always up to something!", category: "SCIENCE", source: "curated" },
  { id: "curated-36", setup: "What did the pirate say on his 80th birthday?", punchline: "'Aye matey!'", category: "DAD", source: "curated" },
  { id: "curated-37", setup: "Why can't you hear a pterodactyl in the bathroom?", punchline: "Because the 'P' is silent!", category: "PUN", source: "curated" },
  { id: "curated-38", setup: "How does a software engineer make coffee?", punchline: "Java virtual grind!", category: "TECH", source: "curated" },
  { id: "curated-39", setup: "Why was the belt arrested?", punchline: "For holding up a pair of pants!", category: "PUN", source: "curated" },
  { id: "curated-40", setup: "What did the janitor say when he jumped out of the closet?", punchline: "'Supplies!'", category: "PUN", source: "curated" },
  { id: "curated-41", setup: "Why do crabs never give to charity?", punchline: "Because they are shellfish!", category: "DAD", source: "curated" },
  { id: "curated-42", setup: "Why did the developer go broke?", punchline: "Because he used up all his cache!", category: "TECH", source: "curated" },
  { id: "curated-43", setup: "What do you call a fish without eyes?", punchline: "A fsh!", category: "DAD", source: "curated" },
  { id: "curated-44", setup: "Why did the cell phone wear glasses?", punchline: "Because it lost its contacts!", category: "TECH", source: "curated" },
  { id: "curated-45", setup: "What is an astronaut's favorite key on a keyboard?", punchline: "The Space bar!", category: "SCIENCE", source: "curated" },
  { id: "curated-46", setup: "Why did the cookie go to the hospital?", punchline: "Because it felt crummy!", category: "DAD", source: "curated" },
  { id: "curated-47", setup: "Why do bees have sticky hair?", punchline: "Because they use honeycombs!", category: "DAD", source: "curated" },
  { id: "curated-48", setup: "Why was the stadium so cool?", punchline: "Because it was filled with fans!", category: "DAD", source: "curated" },
  { id: "curated-49", setup: "What did the big flower say to the little flower?", punchline: "'Hi bud!'", category: "DAD", source: "curated" },
  { id: "curated-50", setup: "How many programmers does it take to change a lightbulb?", punchline: "None, that's a hardware problem!", category: "TECH", source: "curated" },
  { id: "curated-51", setup: "Why did the tomato blush?", punchline: "Because it saw the salad dressing!", category: "PUN", source: "curated" },
  { id: "curated-52", setup: "What do you call a bear with no teeth?", punchline: "A gummy bear!", category: "DAD", source: "curated" },
  { id: "curated-53", setup: "What's orange and sounds like a parrot?", punchline: "A carrot!", category: "DAD", source: "curated" },
  { id: "curated-54", setup: "Why did the music teacher need a ladder?", punchline: "To reach the high notes!", category: "DAD", source: "curated" },
  { id: "curated-55", setup: "How do you make holy water?", punchline: "You boil the hell out of it!", category: "DAD", source: "curated" },
  { id: "curated-56", setup: "Why do ducks have feathers?", punchline: "To cover their butt quacks!", category: "DAD", source: "curated" },
  { id: "curated-57", setup: "What did the calendar say when it got promoted?", punchline: "'My days are numbered!'", category: "WORK", source: "curated" },
  { id: "curated-58", setup: "Why did the employee get fired from the keyboard factory?", punchline: "Because he wasn't putting in enough shifts!", category: "WORK", source: "curated" },
  { id: "curated-59", setup: "What do you call an honest politician?", punchline: "A 404 Not Found error!", category: "TECH", source: "curated" },
  { id: "curated-60", setup: "Why was the mushroom invited to every party?", punchline: "Because he was a fungi!", category: "SCIENCE", source: "curated" },
  { id: "curated-61", setup: "What did the limestone say to the geologist?", punchline: "'Don't take me for granite!'", category: "SCIENCE", source: "curated" },
  { id: "curated-62", setup: "What do you get when you cross a snowman with a vampire?", punchline: "Frostbite!", category: "PUN", source: "curated" },
  { id: "curated-63", setup: "Why do Minecraft players never get sunburned?", punchline: "Because they live under blocks!", category: "GAMING", source: "curated" },
  { id: "curated-64", setup: "Why was Sonic late to the meeting?", punchline: "He took the slow lane by mistake!", category: "GAMING", source: "curated" },
  { id: "curated-65", setup: "What do you call a pencil with two erasers?", punchline: "Pointless!", category: "PUN", source: "curated" },
  { id: "curated-66", setup: "Why was Cinderella so bad at soccer?", punchline: "Because she kept running away from the ball!", category: "DAD", source: "curated" },
  { id: "curated-67", setup: "What did the tie say to the hat?", punchline: "'You go on ahead, I'll hang around!'", category: "DAD", source: "curated" },
  { id: "curated-68", setup: "Why did the robot go on vacation?", punchline: "To recharge its batteries!", category: "TECH", source: "curated" },
  { id: "curated-69", setup: "What do you call two birds in love?", punchline: "Tweet-hearts!", category: "PUN", source: "curated" },
  { id: "curated-70", setup: "Why do elevators make great storytellers?", punchline: "Because they work on so many levels!", category: "PUN", source: "curated" },
  { id: "curated-71", setup: "What did the left eye say to the right eye?", punchline: "'Between you and me, something smells!'", category: "DAD", source: "curated" },
  { id: "curated-72", setup: "Why don't eggs tell jokes?", punchline: "They'd crack each other up!", category: "DAD", source: "curated" },
  { id: "curated-73", setup: "What do you call a boomerang that doesn't come back?", punchline: "A stick!", category: "DAD", source: "curated" },
  { id: "curated-74", setup: "How do you know if a joke is a dad joke?", punchline: "When it becomes apparent!", category: "DAD", source: "curated" },
  { id: "curated-75", setup: "Why did the web developer leave the restaurant?", punchline: "Because of the bad table layout!", category: "TECH", source: "curated" },
];

export function splitJokeSetupAndPunchline(rawText: string): {
  setup: string;
  punchline: string | null;
} {
  const cleaned = rawText.replace(/\r\n/g, "\n").trim();
  if (!cleaned) {
    return { setup: "", punchline: null };
  }

  const lines = cleaned
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length >= 2) {
    return {
      setup: lines[0],
      punchline: lines.slice(1).join(" "),
    };
  }

  const qIndex = cleaned.indexOf("? ");
  if (qIndex > 0 && qIndex < cleaned.length - 3) {
    const setup = cleaned.slice(0, qIndex + 1).trim();
    const punchline = cleaned.slice(qIndex + 2).trim();
    if (setup && punchline) {
      return { setup, punchline };
    }
  }

  return { setup: cleaned, punchline: null };
}

export function normalizeOfficialJoke(raw: RawOfficialJoke): NormalizedJoke | null {
  const setup = typeof raw.setup === "string" ? raw.setup.trim() : "";
  const punchline = typeof raw.punchline === "string" ? raw.punchline.trim() : "";
  if (!setup) return null;

  const rawId = raw.id !== undefined && raw.id !== null ? String(raw.id).trim() : "";
  const safeId = rawId || `${setup.slice(0, 24)}-${punchline.slice(0, 12)}`;
  const rawType = typeof raw.type === "string" ? raw.type.toLowerCase().trim() : "general";
  const category = OFFICIAL_CATEGORY_MAP[rawType] ?? rawType.toUpperCase();

  return {
    id: `official-${safeId}`,
    setup,
    punchline: punchline || null,
    category: category || "GENERAL",
    source: "official-joke-api",
  };
}

export function normalizeIcanHazDadJoke(raw: RawIcanHazDadJoke): NormalizedJoke | null {
  const jokeText = typeof raw.joke === "string" ? raw.joke.trim() : "";
  if (!jokeText) return null;

  const rawId = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : jokeText.slice(0, 24);
  const { setup, punchline } = splitJokeSetupAndPunchline(jokeText);
  if (!setup) return null;

  return {
    id: `dadjoke-${rawId}`,
    setup,
    punchline,
    category: "DAD",
    source: "icanhazdadjoke",
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function dedupeJokes(jokes: NormalizedJoke[], excludeIds: string[] = []): NormalizedJoke[] {
  const excluded = new Set(excludeIds);
  const seen = new Set<string>();
  const result: NormalizedJoke[] = [];

  for (const joke of jokes) {
    if (!joke.setup || seen.has(joke.id) || excluded.has(joke.id)) continue;
    seen.add(joke.id);
    result.push(joke);
  }

  return result;
}

export async function fetchOfficialJokeBatch(
  fetchImpl: typeof fetch = fetch
): Promise<NormalizedJoke[]> {
  const response = await fetchImpl("https://official-joke-api.appspot.com/jokes/ten", {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
      ? AbortSignal.timeout(4500)
      : undefined,
  });

  if (!response.ok) {
    throw new Error(`Official Joke API returned HTTP ${response.status}`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Official Joke API returned unexpected payload");
  }

  return data
    .map((item) => normalizeOfficialJoke(item as RawOfficialJoke))
    .filter((item): item is NormalizedJoke => item !== null);
}

export async function fetchIcanHazDadJokeBatch(
  fetchImpl: typeof fetch = fetch,
  requestedPage?: number
): Promise<NormalizedJoke[]> {
  const page = requestedPage && requestedPage > 0 ? requestedPage : Math.floor(Math.random() * 25) + 1;
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": DAD_JOKE_USER_AGENT,
  };
  const signal =
    typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
      ? AbortSignal.timeout(4500)
      : undefined;

  const searchRes = await fetchImpl(
    `https://icanhazdadjoke.com/search?limit=10&page=${page}`,
    { headers, cache: "no-store", signal }
  );

  if (searchRes.ok) {
    const payload = (await searchRes.json()) as {
      results?: RawIcanHazDadJoke[];
      total_pages?: number;
    };
    const normalized = Array.isArray(payload.results)
      ? payload.results
          .map((item) => normalizeIcanHazDadJoke(item))
          .filter((item): item is NormalizedJoke => item !== null)
      : [];

    if (normalized.length > 0) {
      return normalized;
    }

    if (page !== 1) {
      const retryRes = await fetchImpl(
        "https://icanhazdadjoke.com/search?limit=10&page=1",
        { headers, cache: "no-store", signal }
      );
      if (retryRes.ok) {
        const retryPayload = (await retryRes.json()) as { results?: RawIcanHazDadJoke[] };
        const retried = Array.isArray(retryPayload.results)
          ? retryPayload.results
              .map((item) => normalizeIcanHazDadJoke(item))
              .filter((item): item is NormalizedJoke => item !== null)
          : [];
        if (retried.length > 0) return retried;
      }
    }
  }

  // Fallback to single random joke endpoint from icanhazdadjoke.com/api
  const singleRes = await fetchImpl("https://icanhazdadjoke.com/", {
    headers,
    cache: "no-store",
    signal,
  });

  if (!singleRes.ok) {
    throw new Error(`icanhazdadjoke returned HTTP ${singleRes.status}`);
  }

  const singlePayload = (await singleRes.json()) as RawIcanHazDadJoke;
  const single = normalizeIcanHazDadJoke(singlePayload);
  if (!single) {
    throw new Error("icanhazdadjoke returned empty joke payload");
  }
  return [single];
}

export function getCuratedBatch(
  source: JokeFeedSource,
  excludeIds: string[] = [],
  limit = 10
): NormalizedJoke[] {
  const basePool =
    source === "dadjoke"
      ? CURATED_DAD_JOKES.filter((j) => j.category === "DAD")
      : CURATED_DAD_JOKES;

  const filtered = dedupeJokes(basePool, excludeIds);
  const pool = filtered.length > 0 ? filtered : basePool;
  return shuffleArray(pool).slice(0, limit);
}

export async function fetchJokeBatch(
  source: JokeFeedSource = "dadjoke",
  options: {
    fetchImpl?: typeof fetch;
    page?: number;
    excludeIds?: string[];
  } = {}
): Promise<JokeBatchResponse> {
  const { fetchImpl = fetch, page, excludeIds = [] } = options;

  if (source === "curated") {
    return {
      jokes: getCuratedBatch("curated", excludeIds, 20),
      source,
      provider: "curated",
      fallback: false,
    };
  }

  try {
    const rawBatch =
      source === "official"
        ? await fetchOfficialJokeBatch(fetchImpl)
        : await fetchIcanHazDadJokeBatch(fetchImpl, page);

    const deduped = dedupeJokes(rawBatch, excludeIds);
    const jokes = deduped.length > 0 ? deduped : dedupeJokes(rawBatch);

    if (jokes.length > 0) {
      return {
        jokes,
        source,
        provider: source === "official" ? "official-joke-api" : "icanhazdadjoke",
        fallback: false,
      };
    }
  } catch {
    // Graceful offline / rate-limit fallback below
  }

  return {
    jokes: getCuratedBatch(source, excludeIds, 10),
    source,
    provider: "curated",
    fallback: true,
  };
}
