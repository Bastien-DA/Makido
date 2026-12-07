import { Link } from 'react-router';

import { buttonStyles } from './button-styles';
import { Icon } from './Icon';

interface BackLinkProps {
  label?: string;
  to: string;
}

export function BackLink({ label = 'Retour', to }: Readonly<BackLinkProps>) {
  return (
    <Link className={buttonStyles.outline} to={to}>
      <Icon name="arrow-left" />
      {label}
    </Link>
  );
}
