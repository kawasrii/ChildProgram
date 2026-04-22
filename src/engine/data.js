// data.js - Handles loading and saving stages.json

let stagesData = null;

export async function fetchStages() {
    if (stagesData) return stagesData;
    try {
        const res = await fetch('/src/data/stages.json');
        stagesData = await res.json();
        return stagesData;
    } catch (error) {
        console.error("Failed to load stage data:", error);
        return null;
    }
}

export async function saveStages(newData) {
    try {
        const res = await fetch('/api/save-stages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newData)
        });
        if (res.ok) {
            stagesData = newData; // Update local cache
            return true;
        }
        return false;
    } catch (error) {
        console.error("Failed to save stage data:", error);
        return false;
    }
}

export function getStages() {
    return stagesData;
}
