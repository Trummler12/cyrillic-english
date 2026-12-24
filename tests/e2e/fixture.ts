export const ORIGINAL = 'The large model can speak good English, and we like a big test.';

export const FIXTURE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Fixture</title></head>
<body style="font: 16px/1.5 sans-serif; padding: 80px">
<p id="en">${ORIGINAL}</p>
<p id="inline">This is a <a href="#x">simple link</a> in the middle of a line.</p>
<p id="de" lang="de">Der gute Hund ist nicht im Haus und wir haben das nicht gesehen.</p>
<pre id="code">if (this is code) then do not touch it</pre>
<textarea id="input">This is what I want to say to you.</textarea>
<div id="live"></div>
</body></html>`;
