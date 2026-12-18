# TatLan cloud prototype
1. Create a private GitHub repository and upload this extracted project (including render.yaml and requirements.txt). Do not upload databases or secrets.
2. Create a Supabase project. In Connect, copy the session pooler PostgreSQL connection URI (port 5432), replace the password placeholder with the URL-encoded database password. Use sslmode=require. This is DATABASE_URL, not the Supabase HTTP URL.
3. Create a Gemini API key in Google AI Studio. Keep it private.
4. In Render, create a Blueprint from the GitHub repository. Enter DATABASE_URL and GEMINI_API_KEY as secret environment variables. If the configured model is unavailable, set GEMINI_MODEL to a supported Gemini model. Deploy and check /api/health. Free service may sleep.
5. Test signup, login, proposal, mentor and community with dummy data. Cloud database starts empty; no local data migration is included. AI output must be reviewed. No live cloud test has been performed.
6. Rebuild Windows using BUILD_TATLAN_EXE.bat. Put server_url.txt next to dist/TatLan/TatLan.exe containing only the actual HTTPS Render URL. Without this file, the desktop launcher uses the original local backend. Keep the entire dist/TatLan folder.
7. Voice transcription is disabled on the default lightweight cloud deployment. To enable it on a suitably sized server install backend/requirements.txt as well and set ENABLE_CLOUD_VOICE=1; test model download, memory and microphone. Local mode retains existing voice functionality.
8. Before public launch review privacy, authentication rate limits, moderation, quotas, backups and security. Do not use real sensitive data in the prototype. Cloud AI receives user prompts.
