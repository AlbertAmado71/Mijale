// Builds the customer quote page script (docs/q/app.js) from web/quote-page.ts.
// The Supabase URL and anon key are the public values the app ships with (eas.json).
import { build } from 'esbuild';
import fs from 'node:fs';

const env = JSON.parse(fs.readFileSync(new URL('../eas.json', import.meta.url))).build.base.env;
await build({
  entryPoints: ['web/quote-page.ts'],
  outfile: 'docs/q/app.js',
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  legalComments: 'none',
  define: {
    __SUPABASE_URL__: JSON.stringify(env.EXPO_PUBLIC_SUPABASE_URL),
    __SUPABASE_ANON_KEY__: JSON.stringify(env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
  },
});
console.log('docs/q/app.js built');
