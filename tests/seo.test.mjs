import test from 'node:test';
import assert from 'node:assert/strict';
import {SITE_URL, SITE_IMAGE, siteUrl, safeDate, publicSlug, publicImage, textExcerpt, jsonLd} from '../lib/site.ts';

test('all canonical paths use the SENYUMSANTRI production host',()=>{
  assert.equal(SITE_URL,'https://www.senyumsantri.or.id');
  assert.equal(siteUrl('/kalkulator'),SITE_URL+'/kalkulator');
  assert.equal(siteUrl('/'),SITE_URL+'/');
});
test('only valid slugs become indexable links',()=>{
  for(const invalid of ['','..','x/y','x?y','x#y','x%2Fy',' x ',null])assert.equal(publicSlug(invalid),undefined);
  assert.equal(publicSlug('pelatihan-matan'),'pelatihan-matan');
});
test('dates are honest, not manufactured from the current time',()=>{
  assert.equal(safeDate('bad'),undefined);
  assert.equal(safeDate('2026-12-22T00:00:00Z'),'2026-12-22T00:00:00.000Z');
});
test('social metadata provides valid fallback and JPEG transform',()=>{
  assert.equal(publicImage(undefined),SITE_IMAGE);
  assert.equal(publicImage('javascript:alert(1)'),SITE_IMAGE);
  assert.equal(publicImage('http://example.com/img.jpg'),SITE_IMAGE);
  const u=new URL(publicImage('https://cdn.sanity.io/images/fixture/production/foo.jpg?auto=format&w=200'));
  assert.equal(u.searchParams.get('w'),'1200');assert.equal(u.searchParams.get('h'),'630');
  assert.equal(u.searchParams.get('fm'),'jpg');assert.equal(u.searchParams.has('auto'),false);
});
test('PortableText produces descriptive text only, with bounded length',()=>{
  assert.equal(textExcerpt([{_type:'block',children:[{text:'  Artikel  '},{text:' Santri'}]},{_type:'image'}]),'Artikel Santri');
  assert.ok(textExcerpt('a '.repeat(200)).length<=160);
});
test('structured data escapes script breaking angle brackets',()=>{
  const value=jsonLd({headline:'</script><script>bad</script>'});
  assert.ok(!value.includes('<'));assert.equal(JSON.parse(value).headline,'</script><script>bad</script>');
});
