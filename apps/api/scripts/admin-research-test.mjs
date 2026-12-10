import assert from 'node:assert/strict';
import { parseResearchResponse } from '../src/lib/admin-research.ts';

const result = parseResearchResponse({ outputs: [
  { type: 'tool.execution', name: 'web_search' },
  { type: 'message.output', content: [
    { type: 'text', text: 'Araşdırma nəticəsi.' },
    { type: 'tool_reference', tool: 'web_search', title: 'DİM', url: 'https://dim.gov.az/' },
    { type: 'tool_reference', tool: 'web_search', title: 'Təkrar', url: 'https://dim.gov.az/' },
    { type: 'tool_reference', tool: 'web_search', title: 'Yanlış', url: 'javascript:alert(1)' },
    { type: 'tool_reference', tool: 'other', title: 'Başqa', url: 'https://example.org/' },
  ] },
] });
assert.equal(result.answer, 'Araşdırma nəticəsi.');
assert.equal(result.searched, true);
assert.deepEqual(result.sources, [{ title: 'DİM', url: 'https://dim.gov.az/' }]);
assert.deepEqual(parseResearchResponse({ outputs: [{ type: 'message.output', content: 'Cavab' }] }), { answer: 'Cavab', sources: [], suggestedLinks: [], searched: false });
const withoutCitations = parseResearchResponse({ outputs: [
  { type: 'tool.execution', name: 'web_search' },
  { type: 'message.output', content: 'Mənbə https://dim.gov.az/ və https://dim.gov.az/.' },
] });
assert.deepEqual(withoutCitations.sources, []);
assert.deepEqual(withoutCitations.suggestedLinks, ['https://dim.gov.az/']);
console.log('Admin research response tests passed.');
