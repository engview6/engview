"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { loadConfig, loadRegisters, loadSample, type Config, type Registers } from "@/lib/data";

const DataContext = createContext<Registers | null>(null);
export const useRegisters = () => useContext(DataContext)!;

type Google = { accounts: { id: { initialize: (o: object) => void; renderButton: (el: HTMLElement, o: object) => void; disableAutoSelect: () => void } } };
declare global { interface Window { google?: Google } }
const KEY = "engview.idToken";

function SignIn({ clientId, error, onToken }: { clientId: string; error: string; onToken: (t: string) => void }) {
  const button = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const render = () => {
      window.google!.accounts.id.initialize({ client_id: clientId, callback: (r: { credential: string }) => onToken(r.credential) });
      window.google!.accounts.id.renderButton(button.current!, { theme: "outline", size: "large", text: "signin_with", locale: "en" });
    };
    if (window.google) return render();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = render;
    document.head.appendChild(script);
  }, [clientId, onToken]);
  return (
    <main className="signin">
      <div className="card">
        <div className="brand-symbol">EV</div>
        <h1>EngView</h1>
        <p>Engineering • Projects • Investment</p>
        {error && <p className="alert">{error}</p>}
        <div ref={button} />
      </div>
    </main>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<Config | null>(null);
  const [token, setToken] = useState("");
  const [data, setData] = useState<Registers | null>(null);
  const [error, setError] = useState("");
  const sample = !!config && !config.googleClientId;

  const signOut = useCallback((message = "") => {
    sessionStorage.removeItem(KEY);
    window.google?.accounts.id.disableAutoSelect();
    setToken(""); setData(null); setError(message);
  }, []);
  const signedIn = useCallback((t: string) => { sessionStorage.setItem(KEY, t); setError(""); setToken(t); }, []);

  useEffect(() => {
    setToken(sessionStorage.getItem(KEY) ?? "");
    loadConfig().then(setConfig).catch(() => setError("EngView could not load its settings."));
  }, []);

  useEffect(() => {
    if (!config || (!sample && !token)) return;
    (sample ? loadSample() : loadRegisters(config.gatewayUrl, token))
      .then(setData)
      .catch((e: Error) => signOut(e.message));
  }, [config, sample, token, signOut]);

  if (!config) return <p className="loading">{error || "Loading…"}</p>;
  if (!sample && !token) return <SignIn clientId={config.googleClientId} error={error} onToken={signedIn} />;
  if (!data) return <p className="loading">{error || "Loading project data…"}</p>;

  return (
    <div className="shell">
      <aside>
        <Sidebar />
        <div className="who">
          <small>{sample ? "Sample data" : "Signed in"}</small>
          {!sample && <button type="button" onClick={() => signOut()}>Sign out</button>}
        </div>
      </aside>
      <main>
        <div className="top-brand">
          <div className="brand-left">
            <div className="brand-symbol">EV</div>
            <div><div className="brand-name">EngView</div><div className="brand-caption">Engineering • Projects • Investment</div></div>
          </div>
          <div className="brand-pill">Aitken Spence Plantations</div>
        </div>
        <DataContext.Provider value={data}>{children}</DataContext.Provider>
      </main>
    </div>
  );
}
