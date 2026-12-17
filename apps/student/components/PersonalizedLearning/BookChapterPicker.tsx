import { isKnowledgeExceptionDemo } from '../../data/knowledgeExceptionDemo';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Check } from 'lucide-react';
import { catalogPath, type Catalog } from './bookLearningGraph';

export function BookChapterPicker({ chapters, selectedId, onSelect, onClearChapter, onSimulateChapter }: {
  chapters: Catalog[]; selectedId?: string; onSelect: (section: Catalog) => void;
  onClearChapter?: (chapter: Catalog) => void; onSimulateChapter?: (chapter: Catalog) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const menuId = React.useId();
  const path = catalogPath(chapters, selectedId);
  const selectedChapter = path[0];
  const selectedSection = path.at(-1);
  const breadcrumb = path.map(item => item.name).join(' / ');
  const [expanded, setExpanded] = useState(new Set<string>());
  const [browsingId, setBrowsingId] = useState('');
  const chapter = chapters.find(item => item.id === browsingId) ?? selectedChapter ?? chapters[0];
  function close() {
    setVisible(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    const panel = menu.current;
    const workspace = panel?.closest<HTMLElement>('.bkl-workspace');
    if (!panel || !workspace) return;
    function dismiss(event: Event) {
      const target = event.target as Node;
      if (!panel?.contains(target) && !trigger.current?.contains(target)) setVisible(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
    }
    const resize = () => {
      const rect = workspace.getBoundingClientRect();
      if (!rect.height) return;
      const height = (rect.bottom - panel.getBoundingClientRect().top) * workspace.offsetHeight / rect.height;
      panel.style.maxHeight = Math.min(440, height - 12) + 'px';
      panel.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(workspace);
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [visible]);

  function renderSection(section: Catalog, root: Catalog, depth: number): React.ReactNode {
    const branch = section.children.length > 0;
    const open = expanded.has(section.id);
    const selected = selectedId === section.id;
    return <li key={section.id}>
      <button type="button" style={{ paddingLeft: 10 + depth * 18 }}
        aria-expanded={branch ? open : undefined} aria-pressed={branch ? undefined : selected}
        onClick={() => {
          if (!branch) { onSelect(section); close(); return; }
          setBrowsingId(root.id);
          const next = new Set(expanded);
          if (open) next.delete(section.id); else next.add(section.id);
          setExpanded(next);
        }}>
        {branch ? (open ? <ChevronDown size={15} /> : <ChevronRight size={15} />) : <i />}
        <span>{section.name}</span>
        {selected && <Check size={15} aria-hidden="true" />}
      </button>
      {branch && open && <ul>{section.children.map(child => renderSection(child, root, depth + 1))}</ul>}
    </li>;
  }

  return <>
    <button ref={trigger} type="button" className="bkl-chapter-selector" aria-label="选择章节"
      aria-haspopup="dialog" aria-expanded={visible} aria-controls={visible ? menuId : undefined}
      onClick={() => {
        if (visible) { close(); return; }
        setBrowsingId(selectedChapter?.id ?? chapters[0]?.id ?? '');
        setExpanded(new Set(path.map(item => item.id)));
        setVisible(true);
      }}>
      <BookOpen size={19} aria-hidden="true" />
      <span title={breadcrumb}><strong>{selectedSection?.name ?? '选择章节'}</strong></span>
      <ChevronDown size={15} aria-hidden="true" />
    </button>
    {visible && <div ref={menu} id={menuId} className="bkl-catalog-menu" role="dialog" aria-label="教材目录">
      <header>
        <strong title={chapter?.name}>{chapter?.name ?? '教材目录'}</strong>
        {chapter && !isKnowledgeExceptionDemo(chapter.id) && <div className="bkl-chapter-actions">
          {onSimulateChapter && <button type="button" onClick={() => { onSimulateChapter(chapter); close(); }}>模拟学情（演示用）</button>}
          {onClearChapter && <button type="button" onClick={() => { onClearChapter(chapter); close(); }}>清空学情（演示用）</button>}
        </div>}
      </header>
      <ul aria-label="章节列表">{chapters.map(item => renderSection(item, item, 0))}</ul>
    </div>}
  </>;
}
