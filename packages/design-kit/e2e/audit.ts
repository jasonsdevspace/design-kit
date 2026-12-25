import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/*
 * The accessibility check every spec makes, design-kit's own and the site's, so each fails the same
 * way. It takes nothing from the page helpers, which build the sheets as they load.
 */

/**
 * Fails where axe finds anything wrong in the page, or in the part of it that `include` names, and
 * says for each element the rule it breaks and why, such as the contrast measured. `at` says which
 * case failed, for a check made in a loop. What axe cannot settle by itself, such as a contrast over
 * a picture, is no failure.
 */
export const expectNoFindings = async (
    page: Page,
    { include, at }: { readonly include?: string; readonly at?: string } = {}
): Promise<void> => {
    const axe = new AxeBuilder({ page });
    if (include !== undefined) axe.include(include);
    const { violations } = await axe.analyze();
    expect(
        violations.flatMap(({ id, nodes }) =>
            nodes.map(
                ({ target, failureSummary = '' }) =>
                    `${id} at ${target.flat().join(' ')}: ${failureSummary.replace(/\s+/g, ' ')}`
            )
        ),
        at
    ).toEqual([]);
};
