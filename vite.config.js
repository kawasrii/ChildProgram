import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

// Vite Plugin to allow saving stages.json from the browser
function stageSaverPlugin() {
    return {
        name: 'stage-saver',
        configureServer(server) {
            server.middlewares.use(async (req, res, next) => {
                if (req.url === '/api/save-stages' && req.method === 'POST') {
                    let body = '';
                    req.on('data', chunk => {
                        body += chunk.toString();
                    });
                    req.on('end', () => {
                        try {
                            const data = JSON.parse(body);
                            const filePath = path.resolve(__dirname, 'src/data/stages.json');
                            fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

                            res.setHeader('Content-Type', 'application/json');
                            res.end(JSON.stringify({ success: true }));
                        } catch (error) {
                            res.statusCode = 500;
                            res.end(JSON.stringify({ success: false, error: error.message }));
                        }
                    });
                } else {
                    next();
                }
            });
        }
    };
}

export default defineConfig({
    server: {
        port: 3000,
        open: true,
    },
    build: {
        outDir: 'dist',
    },
    plugins: [stageSaverPlugin()]
});
