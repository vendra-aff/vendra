import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = dir + '/' + file;
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      if (file.endsWith('.js') || file.endsWith('.jsx')) results.push(file);
    }
  });
  return results;
}

const targetUrl = 'https://vendra-io.onrender.com';
const replacement = "`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}$1`";

const files = walk(path.join(__dirname, 'src'));
let count = 0;
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  if (content.includes(targetUrl)) {
    const regex = /['"]https:\/\/vendra-io\.onrender\.com([^'"]*)['"]/g;
    content = content.replace(regex, replacement);
    
    const regexBackticks = /`https:\/\/vendra-io\.onrender\.com([^`]*)`/g;
    content = content.replace(regexBackticks, replacement);
    
    fs.writeFileSync(file, content, 'utf8');
    count++;
    console.log('Updated', file);
  }
});
console.log(`Replaced URLs in ${count} files.`);
