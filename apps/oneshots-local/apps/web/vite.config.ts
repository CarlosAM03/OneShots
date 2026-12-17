import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
export default defineConfig(({mode}) => {
 if (mode !== 'dm' && mode !== 'lan') throw new Error('Use --mode dm or lan');
 return {root:resolve(import.meta.dirname,mode),plugins:[react()],build:{outDir:resolve(import.meta.dirname,'dist',mode),emptyOutDir:true,sourcemap:false}};
});
