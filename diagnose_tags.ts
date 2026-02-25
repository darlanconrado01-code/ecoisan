import fs from 'fs';

const filePath = 'd:/sistemas/EcoIsan/src/App.tsx';
const content = fs.readFileSync(filePath, 'utf-8');

function countTags(content: string, tag: string) {
    const opening = (content.match(new RegExp(`<${tag}(\\s|>)`, 'g')) || []).length;
    const closing = (content.match(new RegExp(`</${tag}>`, 'g')) || []).length;
    return { opening, closing };
}

console.log('Divs:', countTags(content, 'div'));
console.log('Tables:', countTags(content, 'table'));
console.log('Tbodys:', countTags(content, 'tbody'));
console.log('Motion Divs:', countTags(content, 'motion.div'));
console.log('Motion Sections:', countTags(content, 'motion.section'));
console.log('Tables headers:', countTags(content, 'thead'));
