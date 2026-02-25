import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

let stack: { tag: string, line: number }[] = [];
// Use a more careful regex for tags including AnimatePresence
const tagRegex = /<(\/?)(div|motion\.div|motion\.section|table|tbody|thead|AnimatePresence)(\s|>|$)/g;

lines.forEach((line, index) => {
    let match;
    while ((match = tagRegex.exec(line)) !== null) {
        const isClosing = match[1] === '/';
        const tag = match[2];
        const lineNumber = index + 1;

        if (isClosing) {
            if (stack.length === 0) {
                console.log(`Error: Closing tag </${tag}> found on line ${lineNumber} but stack is empty.`);
            } else {
                const last = stack.pop();
                if (last?.tag !== tag) {
                    console.log(`Error: Mismatched tag. Found </${tag}> on line ${lineNumber}, but expected </${last?.tag}> (opened on line ${last?.line}).`);
                }
            }
        } else {
            stack.push({ tag, line: lineNumber });
        }
    }
});

if (stack.length > 0) {
    console.log('Unclosed tags:');
    stack.forEach(s => console.log(`${s.tag} opened on line ${s.line}`));
} else {
    console.log('All tracked tags are balanced!');
}
