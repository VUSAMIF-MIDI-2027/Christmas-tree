import Image from "next/image";
import Link from "next/link";
import { Animation } from "./animation";

export function Greeting({ en = false }: { en?: boolean }) {
  const file = en ? "christmas_reel_en.py" : "christmas_reel.py";
  const download = en ? "Download Python code" : "Atsisiųsti Python kodą";
  return (
    <main>
      <Animation en={en}>
        <a className="brand" href={en ? "https://mif.vusa.lt/en" : "https://mif.vusa.lt/lt"}
          target="_blank" rel="noopener noreferrer">
          <Image src="/MIF3.png" alt="VU SA MIF" width={104} height={109} preload />
        </a>
        <nav aria-label={en ? "Language" : "Kalba"}>
          <Link href="/" lang="lt" hrefLang="lt" aria-label="Lietuvių" aria-current={!en ? "page" : undefined}>LT</Link>
          <Link href="/en" lang="en" hrefLang="en" aria-label="English" aria-current={en ? "page" : undefined}>EN</Link>
        </nav>
      </Animation>
      <footer>
        <a href={"/" + file} download={file} title={download} aria-label={download}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v12M7 10l5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
          </svg>
          {en ? "Python code" : "Python kodas"}
        </a>
        <span aria-hidden="true">·</span>
        <a href="https://github.com/VUSAMIF-MIDI-2027/Christmas-tree"
          target="_blank" rel="noopener noreferrer"
          aria-label={en ? "GitHub repository (opens in a new tab)" : "GitHub saugykla (atsidaro naujame skirtuke)"}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.24c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.31-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.31c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
          </svg>
          GitHub
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 13 13 3M4 3h9v9" />
          </svg>
        </a>
      </footer>
    </main>
  );
}
