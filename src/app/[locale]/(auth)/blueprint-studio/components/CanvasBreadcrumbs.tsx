'use client';

import { useState, useEffect } from 'react';
import { Breadcrumb, BreadcrumbItem, Tooltip } from '@carbon/react';
import { Warning } from '@carbon/react/icons';
import { useAppSelector } from '@/lib/store/hooks';
import { env } from '@/lib/env';
import { fetchBreadcrumbs } from '@/lib/api/canvas';
import type { BreadcrumbsResponse } from '@/types/blueprint/canvas';

/** Carbon warning yellow — used for the fragment-warning icon in breadcrumbs. */
const CARBON_WARNING_COLOR = '#f1c21b';

/** Gap (px) between the warning icon and crumb label inline. */
const BREADCRUMB_ICON_GAP_PX = 4;

// ---------------------------------------------------------------------------
// CanvasBreadcrumbs — Gap 12
// Shows the ancestor chain from the blueprint root to the currently selected
// canvas node. Refreshes whenever selectedNodeId changes. Surfaces a warning
// icon on any FRAGMENT_REF ancestor that has a fragment_warning message.
// ---------------------------------------------------------------------------

interface CanvasBreadcrumbsProps {
  tenantId?: string;
}

export default function CanvasBreadcrumbs({ tenantId = '' }: CanvasBreadcrumbsProps) {
  const selectedNodeId = useAppSelector((s) => s.blueprintStudio.selectedNodeId);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbsResponse | null>(null);

  useEffect(() => {
    if (!selectedNodeId || env.NEXT_PUBLIC_CANVAS_ENABLED !== 'true') {
      setBreadcrumbs(null);
      return;
    }
    let cancelled = false;
    fetchBreadcrumbs(selectedNodeId, tenantId)
      .then((data) => {
        if (!cancelled) setBreadcrumbs(data);
      })
      .catch(() => {
        if (!cancelled) setBreadcrumbs(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedNodeId, tenantId]);

  if (!breadcrumbs || breadcrumbs.ancestors.length === 0) return null;

  const allCrumbs = [
    ...breadcrumbs.ancestors,
    {
      node_id: breadcrumbs.current_node_id,
      node_name: '(current)',
      node_type: '',
      depth: breadcrumbs.current_depth,
      fragment_warning: undefined,
    },
  ];

  return (
    <Breadcrumb noTrailingSlash aria-label="Canvas node breadcrumbs">
      {allCrumbs.map((crumb, idx) => {
        const isCurrent = idx === allCrumbs.length - 1;
        const hasWarning = Boolean(crumb.fragment_warning);
        return (
          <BreadcrumbItem key={crumb.node_id} isCurrentPage={isCurrent}>
            {hasWarning ? (
              <Tooltip description={crumb.fragment_warning ?? ''} align="bottom">
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: BREADCRUMB_ICON_GAP_PX,
                  }}
                >
                  <Warning size={14} style={{ color: CARBON_WARNING_COLOR }} />
                  {crumb.node_name}
                </span>
              </Tooltip>
            ) : (
              crumb.node_name
            )}
          </BreadcrumbItem>
        );
      })}
    </Breadcrumb>
  );
}
