import { Navigate, useLocation, useParams } from 'react-router-dom';
import { fillPath } from './fillPath';

/**
 * Sends an old URL to its new home, keeping path params and the query string,
 * so bookmarks and links already sent by email or WhatsApp keep working.
 */
const RedirectWithParams = ({ to }: { to: string }) => {
  const params = useParams();
  const { search, hash } = useLocation();
  return <Navigate to={`${fillPath(to, params)}${search}${hash}`} replace />;
};

export default RedirectWithParams;
