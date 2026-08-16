import { Fragment } from 'react';

function inline(text, keyBase) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <b key={`${keyBase}-${i}`}>{part.slice(2, -2)}</b>
    ) : (
      <Fragment key={`${keyBase}-${i}`}>{part}</Fragment>
    )
  );
}

export default function RichText({ text }) {
  const lines = String(text || '').split('\n');
  const blocks = [];
  let list = [];
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={blocks.length} style={{ margin: '8px 0', paddingLeft: 20 }}>
          {list.map((item, i) => (
            <li key={i} style={{ margin: '3px 0' }}>
              {inline(item, `li-${i}`)}
            </li>
          ))}
        </ul>
      );
      list = [];
    }
  };

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('### ')) {
      flush();
      blocks.push(
        <b key={`h-${i}`} style={{ display: 'block', margin: '10px 0 2px' }}>
          {inline(trimmed.slice(4), `h-${i}`)}
        </b>
      );
    } else if (/^(#+)\s/.test(trimmed)) {
      flush();
      blocks.push(
        <b key={`h-${i}`} style={{ display: 'block', fontSize: 15, margin: '10px 0 2px' }}>
          {inline(trimmed.replace(/^#+\s*/, ''), `h-${i}`)}
        </b>
      );
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      list.push(trimmed.replace(/^[-•]\s*/, ''));
    } else if (trimmed === '') {
      flush();
    } else {
      flush();
      blocks.push(<p key={`p-${i}`} style={{ margin: '6px 0' }}>{inline(trimmed, `p-${i}`)}</p>);
    }
  });
  flush();

  return <>{blocks}</>;
}
