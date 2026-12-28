"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { loadConfig, Store, type Config, type Data, type Key } from "@/lib/store";

const StoreContext = createContext<{ store: Store; version: number } | null>(null);
export const useStore = () => useContext(StoreContext)!.store;

/** Loads the named registers for a page and reloads them after a save. */
export function useData<K extends Key>(...keys: K[]) {
  const { store, version } = useContext(StoreContext)!;
  const [state, setState] = useState<{ data: Pick<Data, K> | null; error: string }>({ data: null, error: "" });
  const wanted = keys.join();
  useEffect(() => {
    let live = true;
    store.load(wanted.split(",") as Key[])
      .then((data) => live && setState({ data: data as Pick<Data, K>, error: "" }))
      .catch((e: Error) => live && setState({ data: null, error: e.message }));
    return () => { live = false; };
  }, [store, version, wanted]);
  return state;
}

export function Waiting({ error }: { error: string }) {
  return error ? <p className="alert">{error}</p> : <p className="loading">Loading data…</p>;
}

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
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const sample = !!config && !config.googleClientId;

  const signOut = useCallback((message = "") => {
    sessionStorage.removeItem(KEY);
    window.google?.accounts.id.disableAutoSelect();
    setToken(""); setError(message);
  }, []);
  const signedIn = useCallback((t: string) => { sessionStorage.setItem(KEY, t); setError(""); setToken(t); }, []);

  useEffect(() => {
    setToken(sessionStorage.getItem(KEY) ?? "");
    loadConfig().then(setConfig).catch(() => setError("EngView could not load its settings."));
  }, []);

  const store = useMemo(() => (config && (sample || token) ? new Store(config, token, signOut) : null), [config, sample, token, signOut]);
  useEffect(() => { if (store) store.onChange = () => setVersion((v) => v + 1); }, [store]);
  const value = useMemo(() => (store ? { store, version } : null), [store, version]);

  if (!config) return <p className="loading">{error || "Loading…"}</p>;
  if (!value) return <SignIn clientId={config.googleClientId} error={error} onToken={signedIn} />;

  return (
    <div className="shell">
      <aside>
        <Sidebar />
        <div className="who">
          <small>{sample ? "Sample mode: nothing is saved" : "Signed in"}</small>
          <button type="button" onClick={() => value.store.refresh()}>Refresh data</button>
          {!sample && <button type="button" onClick={() => signOut()}>Sign out</button>}
        </div>
      </aside>
      <main>
        <div className="top-brand">
          <div className="brand-left">
            <div className="brand-symbol">EV</div>
            <div><div className="brand-name">EngView</div><div className="brand-caption">Engineering • Projects • Investment</div></div>
          </div>
          <img className="company-logo" src={`${process.env.NEXT_PUBLIC_BASE}/aitken-spence-plantations.png`} width={221} height={43} alt="Aitken Spence Plantations" />
        </div>
        <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
      </main>
    </div>
  );
}
