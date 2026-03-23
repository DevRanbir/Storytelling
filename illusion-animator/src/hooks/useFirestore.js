import { useState, useEffect } from 'react';
import { firestore } from '../firebase';
import { collection, query, onSnapshot, orderBy, doc } from 'firebase/firestore';

/**
 * Hook to subscribe to a Firestore collection
 * @param {string} collectionName - name of the collection (e.g., 'stories')
 * @returns {object} { data, loading, error }
 */
export function useFirestoreCollection(collectionName) {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!collectionName) {
            setData([]);
            setLoading(false);
            return;
        }

        try {
            const collectionRef = collection(firestore, collectionName);
            // Default sort by createdAt desc if it exists, otherwise just get all
            const q = query(collectionRef, orderBy('createdAt', 'desc'));

            const unsubscribe = onSnapshot(q, (snapshot) => {
                const docs = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                setData(docs);
                setLoading(false);
            }, (err) => {
                console.error("Firestore Error:", err);
                setError(err);
                setLoading(false);
            });

            return () => unsubscribe();
        } catch (err) {
            console.error("Firestore Setup Error:", err);
            setError(err);
            setLoading(false);
        }
    }, [collectionName]);

    return { data, loading, error };
}

/**
 * Hook to subscribe to a single Firestore document
 * @param {string} collectionName 
 * @param {string} docId 
 */
export function useFirestoreDocument(collectionName, docId) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!collectionName || !docId) {
            setLoading(false);
            return;
        }

        try {
            const docRef = doc(firestore, collectionName, docId);
            const unsubscribe = onSnapshot(docRef, (docSnap) => {
                if (docSnap.exists()) {
                    setData({ id: docSnap.id, ...docSnap.data() });
                } else {
                    setError("Document not found");
                    setData(null);
                }
                setLoading(false);
            }, (err) => {
                console.error("Firestore Doc Error:", err);
                setError(err);
                setLoading(false);
            });

            return () => unsubscribe();
        } catch (err) {
            console.error("Firestore Doc Setup Error:", err);
            setError(err);
            setLoading(false);
        }
    }, [collectionName, docId]);

    return { data, loading, error };
}
