import type { useNetwork } from './NetworkProvider';

type CircleActivity = Pick<ReturnType<typeof useNetwork>, 'inbox' | 'requests' | 'checkIns' | 'incomingCheckIns'>;

export function circleActivitySections({ inbox, requests, checkIns, incomingCheckIns }: CircleActivity) {
  return [
    { id: 'received', href: '/network/requests-received', label: 'Requests received', count: inbox.length },
    { id: 'sent', href: '/network/guidance-requests', label: 'Your guidance requests', count: requests.length },
    { id: 'check-ins', href: '/network/check-ins', label: 'Check-ins', count: checkIns.length + incomingCheckIns.length },
  ] as const;
}
