type SpeechResults = ArrayLike<ArrayLike<{ transcript: string }>>;

export type MealSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: null | ((event: { results: SpeechResults }) => void);
  onerror: null | ((event: { error: string }) => void);
  onend: null | (() => void);
  start: () => void;
  stop: () => void;
  abort: () => void;
};

export type SpeechConstructor = new () => MealSpeechRecognition;
export type MealDictation = { stop: () => void; cancel: () => void };

export function getSpeechConstructor(): SpeechConstructor | undefined {
  const browser = window as Window & {
    SpeechRecognition?: SpeechConstructor;
    webkitSpeechRecognition?: SpeechConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function startMealDictation(
  Recognition: SpeechConstructor,
  options: {
    lang: string;
    text: string;
    onText: (text: string) => void;
    onEnd: () => void;
    onError: (error: string) => void;
  }
): MealDictation {
  const recognition = new Recognition();
  const prefix = options.text.trimEnd();
  let closed = false;
  let receivedSpeech = false;
  let stopping = false;
  let timeout: ReturnType<typeof setTimeout>;
  let stopTimeout: ReturnType<typeof setTimeout>;

  function detach() {
    closed = true;
    clearTimeout(timeout);
    clearTimeout(stopTimeout);
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
  }

  function abort() {
    try { recognition.abort(); } catch { /* An already closed browser session needs no further cleanup. */ }
  }

  function finish(error?: string) {
    if (closed) return;
    detach();
    if (error && error !== "aborted") options.onError(error);
    options.onEnd();
  }

  function stop() {
    if (closed || stopping) return;
    stopping = true;
    clearTimeout(timeout);
    // stop() lets the engine deliver its final transcript before ending.
    stopTimeout = setTimeout(() => { finish(); abort(); }, 3000);
    try { recognition.stop(); } catch { finish(); abort(); }
  }

  recognition.lang = options.lang;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event) => {
    if (closed) return;
    // The engine revises interim results; rebuild this session instead of appending duplicates.
    const segments: string[] = [];
    for (let index = 0; index < event.results.length; index++) {
      segments.push(event.results[index][0]?.transcript ?? "");
    }
    const spoken = segments.join(" ").trim();
    if (!spoken) return;
    receivedSpeech = true;
    options.onText(prefix ? `${prefix} ${spoken}` : spoken);
  };
  recognition.onerror = (event) => { finish(event.error); abort(); };
  recognition.onend = () => finish(receivedSpeech || stopping ? undefined : "no-speech");

  try {
    timeout = setTimeout(stop, 60_000);
    recognition.start();
  } catch (error) {
    detach();
    abort();
    throw error;
  }

  return {
    stop,
    cancel() {
      if (closed) return;
      detach();
      abort();
    }
  };
}
