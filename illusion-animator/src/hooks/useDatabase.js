import { useState, useEffect } from 'react';
import { database } from '../firebase';
import { ref, onValue, set, push, serverTimestamp } from 'firebase/database';

export function useData(path) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!path) {
            setData(null);
            setLoading(false);
            return;
        }

        setData(null);
        setLoading(true);

        const dataRef = ref(database, path);

        const unsubscribe = onValue(dataRef, (snapshot) => {
            const val = snapshot.val();
            setData(val);
            setLoading(false);
        }, (err) => {
            console.error("Database Error:", err);
            setError(err);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [path]);

    const setValue = async (value) => {
        try {
            await set(ref(database, path), value);
        } catch (err) {
            console.error("Set Value Error:", err);
            setError(err);
            throw err;
        }
    };

    const pushValue = async (value) => {
        try {
            const newDataRef = push(ref(database, path));
            await set(newDataRef, { ...value, createdAt: serverTimestamp() });
            return newDataRef.key;
        } catch (err) {
            console.error("Push Value Error:", err);
            setError(err);
            throw err;
        }
    }

    return { data, loading, error, setValue, pushValue };
}
