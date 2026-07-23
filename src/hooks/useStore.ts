import { useState, useEffect, useCallback } from 'react';
import { db } from '../firebase';
import { ref, onValue, set, push, remove as fbRemove, update as fbUpdate } from 'firebase/database';

export type Team = {
  id: string;
  name: string;
  colorHex?: string;
};

export type Event = {
  id: string;
  name: string;
  category: 'on_stage' | 'off_stage';
  day: number;
  date: string;
  time: string;
  venue: string;
};

export type Score = {
  id: string;
  eventId: string;
  teamId: string;
  points: number;
};

export type Winner = {
  id: string;
  eventId: string;
  firstPlace?: string;
  secondPlace?: string;
  thirdPlace?: string;
};

export type Achiever = {
  id: string;
  title: string;
  name: string;
  points: number;
  photoUrl?: string;
};

function useFirebaseData<T>(path: string) {
  const [data, setData] = useState<T[]>([]);
  useEffect(() => {
    const dbRef = ref(db, path);
    const unsubscribe = onValue(dbRef, (snapshot) => {
      if (snapshot.exists()) {
        const val = snapshot.val();
        const arr = Object.keys(val).map(key => ({
          id: key,
          ...val[key]
        }));
        setData(arr);
      } else {
        setData([]);
      }
    });
    return () => unsubscribe();
  }, [path]);
  return data;
}

const DEFAULT_TEAMS: Omit<Team, 'id'>[] = [
  { name: "PG-PhD", colorHex: "#A855F7" },
  { name: "'22 Batch", colorHex: "#3B82F6" },
  { name: "'23 Batch", colorHex: "#10B981" },
  { name: "'24 Batch", colorHex: "#F59E0B" },
  { name: "'25 Batch", colorHex: "#EF4444" },
];

export function useTeams() {
  const teams = useFirebaseData<Team>('teams');

  useEffect(() => {
    const dbRef = ref(db, 'teams');
    onValue(dbRef, (snap) => {
      if (!snap.exists()) {
        DEFAULT_TEAMS.forEach(t => {
          const newRef = push(ref(db, 'teams'));
          set(newRef, t);
        });
      }
    }, { onlyOnce: true });
  }, []);

  return { teams, refresh: () => {} };
}

export function useEvents() {
  const events = useFirebaseData<Event>('events');

  const add = useCallback((ev: Omit<Event, 'id'>) => {
    const newRef = push(ref(db, 'events'));
    set(newRef, ev);
  }, []);

  const update = useCallback((id: string, patch: Partial<Event>) => {
    fbUpdate(ref(db, `events/${id}`), patch);
  }, []);

  const remove = useCallback((id: string) => {
    fbRemove(ref(db, `events/${id}`));
  }, []);

  return { events, refresh: () => {}, add, update, remove };
}

export function useScores() {
  const scores = useFirebaseData<Score>('scores');

  const upsert = useCallback((eventId: string, teamId: string, points: number) => {
    const dbRef = ref(db, 'scores');
    onValue(dbRef, (snap) => {
      let existingId = null;
      if (snap.exists()) {
        const val = snap.val();
        for (const key in val) {
          if (val[key].eventId === eventId && val[key].teamId === teamId) {
            existingId = key;
            break;
          }
        }
      }
      if (existingId) {
        fbUpdate(ref(db, `scores/${existingId}`), { points });
      } else {
        const newRef = push(ref(db, 'scores'));
        set(newRef, { eventId, teamId, points });
      }
    }, { onlyOnce: true });
  }, []);

  const clear = useCallback((eventId: string) => {
    const dbRef = ref(db, 'scores');
    onValue(dbRef, (snap) => {
      if (snap.exists()) {
        const val = snap.val();
        for (const key in val) {
          if (val[key].eventId === eventId) {
            fbRemove(ref(db, `scores/${key}`));
          }
        }
      }
    }, { onlyOnce: true });
  }, []);

  const totalByTeam = useCallback(() => {
    const totals: Record<string, number> = {};
    for (const score of scores) {
      totals[score.teamId] = (totals[score.teamId] || 0) + score.points;
    }
    return totals;
  }, [scores]);

  return { scores, refresh: () => {}, upsert, clear, totalByTeam };
}

export function useWinners() {
  const winners = useFirebaseData<Winner>('winners');

  const upsert = useCallback((eventId: string, patch: { firstPlace?: string; secondPlace?: string; thirdPlace?: string }) => {
    const dbRef = ref(db, 'winners');
    onValue(dbRef, (snap) => {
      let existingId = null;
      if (snap.exists()) {
        const val = snap.val();
        for (const key in val) {
          if (val[key].eventId === eventId) {
            existingId = key;
            break;
          }
        }
      }
      if (existingId) {
        fbUpdate(ref(db, `winners/${existingId}`), patch);
      } else {
        const newRef = push(ref(db, 'winners'));
        set(newRef, { eventId, ...patch });
      }
    }, { onlyOnce: true });
  }, []);

  const remove = useCallback((eventId: string) => {
    const dbRef = ref(db, 'winners');
    onValue(dbRef, (snap) => {
      if (snap.exists()) {
        const val = snap.val();
        for (const key in val) {
          if (val[key].eventId === eventId) {
            fbRemove(ref(db, `winners/${key}`));
          }
        }
      }
    }, { onlyOnce: true });
  }, []);

  return { winners, refresh: () => {}, upsert, remove };
}

export function useAchievers() {
  const achievers = useFirebaseData<Achiever>('achievers');

  const upsert = useCallback((a: Omit<Achiever, 'id'> & { id?: string }) => {
    if (a.id) {
      const { id, ...data } = a;
      fbUpdate(ref(db, `achievers/${id}`), data);
    } else {
      const newRef = push(ref(db, 'achievers'));
      set(newRef, a);
    }
  }, []);

  const remove = useCallback((id: string) => {
    fbRemove(ref(db, `achievers/${id}`));
  }, []);

  return { achievers, refresh: () => {}, upsert, remove };
}
