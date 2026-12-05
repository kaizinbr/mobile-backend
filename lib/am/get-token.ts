export async function getToken(): Promise<string> {
    // Step 1: Fetch the main page to find the JS file
    const mainPageURL = "https://beta.music.apple.com";
    const mainPageResponse = await fetch(mainPageURL);
    if (!mainPageResponse.ok) {
        throw new Error(
            `Failed to fetch main page: ${mainPageResponse.statusText}`,
        );
    }

    const mainPageBody = await mainPageResponse.text();

    // Find the index-legacy JS URI using regexindex~CTR1g85B2L.js
    const jsFileRegex = /\/assets\/index~CTR1g85B2L\.js/;
    const indexJsUri = mainPageBody.match(jsFileRegex)?.[0];

    if (!indexJsUri) {
        throw new Error("Index JS file not found");
    }

    // Step 2: Fetch the JS file to extract the token
    const jsFileURL = mainPageURL + indexJsUri;
    const jsFileResponse = await fetch(jsFileURL);
    if (!jsFileResponse.ok) {
        throw new Error(
            `Failed to fetch JS file: ${jsFileResponse.statusText}`,
        );
    }

    const jsFileBody = await jsFileResponse.text();

    // Extract the token using regex
    const tokenRegex = /eyJh[^"]+/;
    const token = jsFileBody.match(tokenRegex)?.[0];

    if (!token) {
        throw new Error("Token not found in JS file");
    }

    return token;
}
