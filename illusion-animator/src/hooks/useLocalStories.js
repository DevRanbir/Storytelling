import { useState, useEffect } from 'react';
import { api } from '../api';

/**
 * Hook to fetch all stories from local backend API
 * @returns {object} { stories, loading, error, refetch }
 */
export function useLocalStories() {
    const [stories, setStories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchStories = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await api.listStories();
            setStories(data);
        } catch (err) {
            console.error("Error fetching stories:", err);
            setError(err);
            setStories([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStories();
    }, []);

    return { 
        stories, 
        loading, 
        error, 
        refetch: fetchStories 
    };
}

/**
 * Hook to fetch a single story by ID from local backend API
 * @param {string} storyId - The story ID to fetch
 * @returns {object} { story, loading, error, refetch }
 */
export function useLocalStory(storyId) {
    const [story, setStory] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchStory = async () => {
        if (!storyId) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);
            const data = await api.getStory(storyId);
            setStory(data);
        } catch (err) {
            console.error("Error fetching story:", err);
            setError(err);
            setStory(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStory();
    }, [storyId]);

    return { 
        story, 
        loading, 
        error, 
        refetch: fetchStory 
    };
}
