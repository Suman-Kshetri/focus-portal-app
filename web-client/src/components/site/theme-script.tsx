// Runs before first paint so a saved or system dark theme never flashes light.
const script = `(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}
document.documentElement.classList.toggle("dark",t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
