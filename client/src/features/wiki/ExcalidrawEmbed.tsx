import React, { useRef, useEffect, useCallback } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types/types';

interface ExcalidrawEmbedProps {
  data: any;
  onSave: (data: any) => void;
  readOnly?: boolean;
}

const ExcalidrawEmbed: React.FC<ExcalidrawEmbedProps> = ({ data, onSave, readOnly = false }) => {
  const excalidrawRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = useCallback(() => {
    if (!excalidrawRef.current || readOnly) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (!excalidrawRef.current) return;
      const elements = excalidrawRef.current.getSceneElements();
      const appState = excalidrawRef.current.getAppState();
      onSave({ elements, appState });
    }, 2000);
  }, [onSave, readOnly]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const initialData = React.useMemo(() => {
    if (!data) return undefined;
    try {
      const parsed = typeof data === 'string' ? JSON.parse(data) : data;
      return {
        elements: parsed.elements || [],
        appState: { ...parsed.appState, collaborators: [] },
      };
    } catch {
      return undefined;
    }
  }, [data]);

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Excalidraw
        excalidrawAPI={(api) => { excalidrawRef.current = api; }}
        initialData={initialData}
        onChange={handleChange}
        viewModeEnabled={readOnly}
        theme="light"
      />
    </div>
  );
};

export default ExcalidrawEmbed;
