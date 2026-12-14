import { createRequire } from 'module';

const require = createRequire(import.meta.url);

export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx,scss}",
    ],
    theme: {
        extend: {},
    },
    plugins: [],
};                                                                         