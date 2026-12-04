import { useEffect, useState } from 'react';
import { formatHello, HELLO_KEY } from '../core/hello';

export function App() {
  const [value, setValue] = useState<string | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    window.api.getSetting(HELLO_KEY).then(setValue, () => setFailed(true));
  }, []);

  let text = 'Loading…';
  if (failed) text = 'Could not read from the database';
  else if (value !== undefined) text = formatHello(value);

  return (
    <main className="flex h-screen items-center justify-center">
      <p className="text-xl">{text}</p>
    </main>
  );
}
