import { useState } from 'react';

export default function NotesRenderer({ notes, itemIndex }) {
    const [expandedNotes, setExpandedNotes] = useState({});

    if (!notes) return null;
    
    // Handle different data types for notes
    let notesString;
    if (typeof notes === 'string') {
        notesString = notes;
    } else if (Array.isArray(notes)) {
        // Handle Sanity's portable text format (array of blocks)
        notesString = notes
            .filter(block => block._type === 'block')
            .map(block => 
                block.children
                    ? block.children.map(child => child.text).join('')
                    : ''
            )
            .join('\n');
    } else if (typeof notes === 'object') {
        // If it's an object, try to extract text content or stringify properly
        notesString = notes.text || notes.content || notes.value || JSON.stringify(notes);
    } else {
        notesString = String(notes);
    }
    
    // Check if the notes contain the +++ delimiter
    if (!notesString.includes('+++')) {
        return <div className="my-2 whitespace-pre-wrap text-sm">{notesString}</div>;
    }
    
    const parts = notesString.split('+++');
    const before = parts[0];
    const after = parts.slice(1).join('+++');
    const previewText = before.trim();
    const expandedText = after.trim();
    // Keep the line breaks written around the +++ (e.g. +++ at the start or end of a
    // paragraph), so the expanded text starts on its own line; otherwise join with a space
    const gap = (before.match(/\s*$/)[0] + after.match(/^\s*/)[0]).replace(/[^\n]/g, '');
    const joiner = gap || ' ';
    const isExpanded = expandedNotes[itemIndex];
    
    return (
        <div className="my-2 text-sm">
            <span className="whitespace-pre-wrap">{previewText}</span>
            {expandedText && (
                <>
                    {isExpanded && (
                        <span className="whitespace-pre-wrap">{joiner}{expandedText}</span>
                    )}
                    <button
                        onClick={() => setExpandedNotes(prev => ({
                            ...prev,
                            [itemIndex]: !prev[itemIndex]
                        }))}
                        className="text-gray-600 hover:text-gray-800 underline text-sm block"
                    >
                        {isExpanded ? 'Read less' : 'Read more'}
                    </button>
                </>
            )}
        </div>
    );
}
