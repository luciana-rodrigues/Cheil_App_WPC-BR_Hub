import React, { useEffect, useRef, useCallback } from 'react';
import { BlockNoteView } from '@blocknote/mantine';
import { useCreateBlockNote } from '@blocknote/react';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';

interface BlockNoteEditorProps {
  content: any;
  onSave: (content: any) => void;
  readOnly?: boolean;
}

const parseInitialContent = (raw: any): any[] | undefined => {
  if (!raw) return undefined;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {}
  return undefined;
};

const BlockNoteEditor: React.FC<BlockNoteEditorProps> = ({ content, onSave, readOnly = false }) => {
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstMount = useRef(true);

  const initialContent = useRef(parseInitialContent(content)).current;

  const editor = useCreateBlockNote({
    initialContent,
  });

  const handleChange = useCallback(() => {
    if (isFirstMount.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const blocks = editor.document;
      onSave(blocks);
    }, 1500);
  }, [editor, onSave]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      isFirstMount.current = false;
    }, 500);
    return () => {
      clearTimeout(timeout);
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  return (
    <div style={{
      height: '100%',
      overflow: 'auto',
      background: 'var(--color-bg-surface)',
    }}>
      <BlockNoteView
        editor={editor}
        editable={!readOnly}
        onChange={handleChange}
        theme="light"
        style={{ minHeight: '100%' }}
      />
    </div>
  );
};

export default BlockNoteEditor;
