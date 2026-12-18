import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/** Back to where the reader came from, or to the riders list on a fresh tab. */
export const useRiderManagementBack = () => {
  const navigate = useNavigate();

  return useCallback(() => {
    const historyIndex = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof historyIndex === 'number' && historyIndex > 0) {
      navigate(-1);
      return;
    }
    navigate('/riders');
  }, [navigate]);
};
