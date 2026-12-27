import { browser } from 'wxt/browser';
import { exclusionOf, isSame, pageOf, type Reach, reachOf, siteOf, withExclusion } from '../../src/shared/exclusions.ts';
import type { AddressRequest } from '../../src/shared/messages.ts';
import { changeExcluded, loadSettings } from '../../src/shared/settings.ts';
import { byId, translate } from '../../src/ui/dom.ts';
import { report } from './saving.ts';

async function currentAddress(): Promise<URL | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  // Browser pages and stores run no content script, so nobody answers there.
  const address: string | null = await browser.tabs.sendMessage(tab.id, { type: 'address' } satisfies AddressRequest, { frameId: 0 }).catch(() => null);
  return address ? new URL(address) : null;
}

const here = byId<HTMLSelectElement>('here');

function showExcluded(entries: readonly string[], address: URL): void {
  const entry = exclusionOf(entries, address);
  here.value = entry ? reachOf(entry) : '';
  // Something else than what this menu would add: the site above a subdomain, or a page with any query.
  const byOther = entry !== null && !isSame(entry, siteOf(address)) && !isSame(entry, pageOf(address));
  // A change from here would lift that entry, and with it the exclusion of other sites.
  here.disabled = byOther && reachOf(entry) === 'site';
  byId('skipped-by').hidden = !byOther;
  if (byOther) byId('skipped-by').textContent = translate('skippedBy', entry);
}

/** The menu that leaves out the page or site of the current tab. */
export async function showFilter(excluded: readonly string[]): Promise<void> {
  const address = await currentAddress();
  if (address) {
    showExcluded(excluded, address);
    byId('site').textContent = siteOf(address);
    byId('site').title = siteOf(address);
    byId('filter').hidden = false;
    here.addEventListener('change', async () => {
      const entries = await report(changeExcluded((entries) => withExclusion(entries, address, (here.value || null) as Reach | null)));
      showExcluded(entries ?? (await loadSettings()).excluded, address);
    });
  } else {
    byId('not-here').hidden = false;
  }
}
