import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatHello, HELLO_KEY } from '../../core/hello';

export function Home() {
  const [value, setValue] = useState<string | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    window.api.getSetting(HELLO_KEY).then(setValue, () => setFailed(true));
  }, []);

  let text = 'Loading…';
  if (failed) text = 'Could not read from the database';
  else if (value !== undefined) text = formatHello(value);

  return (
    <main className="flex h-screen flex-col items-center justify-center gap-4">
      <p className="text-xl">{text}</p>
      {import.meta.env.DEV && (
        <Link to="/gallery" className="text-primary underline">
          Component gallery
        </Link>
      )}
    </main>
  );
}
