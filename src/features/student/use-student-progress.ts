import { useCallback, useEffect, useState } from "react";
import {
  type AccountProfile,
  type CheckmarkState,
  type ConsentRecord,
  type ConsentStatus,
  type PrivateNote,
  type SalahRecord,
  type StudyTask,
  addNote,
  addStudyTask,
  clearAllCheckmarks,
  createOrFindAccount,
  deleteAccount,
  deleteNote,
  deleteStudyTask,
  eraseAccountData,
  getCheckmarks,
  getConsent,
  getCurrentAccountId,
  getNotes,
  getProfile,
  getSalahRecords,
  getStudyTasks,
  listAccounts,
  setCurrentAccountId,
  setCheckmark,
  setConsent,
  setSalahRecord,
  StorageError,
  toggleStudyTask,
} from "./progress-storage";

export interface StudentProgressState {
  currentAccount: AccountProfile | null;
  accounts: AccountProfile[];
  consent: ConsentRecord;
  checkmarks: CheckmarkState;
  salah: SalahRecord[];
  tasks: StudyTask[];
  notes: PrivateNote[];
  error: string | null;
}

export function useStudentProgress() {
  const [currentAccountId, setCurrentId] = useState<string | null>(null);
  const [currentAccount, setCurrentAccount] = useState<AccountProfile | null>(
    null,
  );
  const [accounts, setAccounts] = useState<AccountProfile[]>([]);
  const [consent, setConsentState] = useState<ConsentRecord>({
    status: "unknown",
    grantedAt: null,
    version: 1,
  });
  const [checkmarks, setCheckmarks] = useState<CheckmarkState>({});
  const [salah, setSalah] = useState<SalahRecord[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [notes, setNotes] = useState<PrivateNote[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback((accountId: string | null) => {
    setError(null);
    try {
      setAccounts(listAccounts());
      if (!accountId) {
        setCurrentAccount(null);
        setConsentState({ status: "unknown", grantedAt: null, version: 1 });
        setCheckmarks({});
        setSalah([]);
        setTasks([]);
        setNotes([]);
        return;
      }
      const profile = getProfile(accountId);
      setCurrentAccount(profile);
      setConsentState(getConsent(accountId));
      setCheckmarks(getCheckmarks(accountId));
      setSalah(getSalahRecords(accountId));
      setTasks(getStudyTasks(accountId));
      setNotes(getNotes(accountId));
    } catch (err) {
      setError(
        err instanceof StorageError
          ? err.message
          : "Could not load saved progress.",
      );
    }
  }, []);

  useEffect(() => {
    try {
      const id = getCurrentAccountId();
      setCurrentId(id);
      refreshAll(id);
    } catch (err) {
      setError(
        err instanceof StorageError
          ? err.message
          : "Could not load saved progress.",
      );
    }
  }, [refreshAll]);

  const switchAccount = useCallback(
    (accountId: string | null) => {
      try {
        setCurrentAccountId(accountId);
        setCurrentId(accountId);
        refreshAll(accountId);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not switch account.",
        );
      }
    },
    [refreshAll],
  );

  const signIn = useCallback(
    (displayName: string) => {
      try {
        const profile = createOrFindAccount(displayName);
        setCurrentId(profile.accountId);
        refreshAll(profile.accountId);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not sign in.",
        );
      }
    },
    [refreshAll],
  );

  const signOut = useCallback(() => {
    switchAccount(null);
  }, [switchAccount]);

  const removeAccount = useCallback(
    (accountId: string) => {
      try {
        deleteAccount(accountId);
        if (currentAccountId === accountId) {
          setCurrentId(null);
          refreshAll(null);
        } else {
          setAccounts(listAccounts());
        }
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not remove account.",
        );
      }
    },
    [currentAccountId, refreshAll],
  );

  const updateConsent = useCallback(
    (status: ConsentStatus) => {
      if (!currentAccountId) return;
      try {
        const record = setConsent(currentAccountId, status);
        setConsentState(record);
        if (status !== "granted") {
          setCheckmarks({});
          setSalah([]);
          setTasks([]);
          setNotes([]);
        } else {
          setCheckmarks(getCheckmarks(currentAccountId));
          setSalah(getSalahRecords(currentAccountId));
          setTasks(getStudyTasks(currentAccountId));
          setNotes(getNotes(currentAccountId));
        }
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not update consent.",
        );
      }
    },
    [currentAccountId],
  );

  const toggleCheckmark = useCallback(
    (courseId: string, value: boolean) => {
      if (!currentAccountId) return;
      try {
        const next = setCheckmark(currentAccountId, courseId, value);
        setCheckmarks(next);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not save checkmark.",
        );
      }
    },
    [currentAccountId],
  );

  const resetCheckmarks = useCallback(() => {
    if (!currentAccountId) return;
    try {
      clearAllCheckmarks(currentAccountId);
      setCheckmarks({});
    } catch (err) {
      setError(
        err instanceof StorageError ? err.message : "Could not reset checkmarks.",
      );
    }
  }, [currentAccountId]);

  const recordSalah = useCallback(
    (record: SalahRecord) => {
      if (!currentAccountId) return;
      try {
        const next = setSalahRecord(currentAccountId, record);
        setSalah(next);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not save Salah record.",
        );
      }
    },
    [currentAccountId],
  );

  const addTask = useCallback(
    (title: string, due: string | null) => {
      if (!currentAccountId) return;
      try {
        const next = addStudyTask(currentAccountId, title, due);
        setTasks(next);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not add study task.",
        );
      }
    },
    [currentAccountId],
  );

  const toggleTask = useCallback(
    (taskId: string) => {
      if (!currentAccountId) return;
      try {
        const next = toggleStudyTask(currentAccountId, taskId);
        setTasks(next);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not update task.",
        );
      }
    },
    [currentAccountId],
  );

  const removeTask = useCallback(
    (taskId: string) => {
      if (!currentAccountId) return;
      try {
        const next = deleteStudyTask(currentAccountId, taskId);
        setTasks(next);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not delete task.",
        );
      }
    },
    [currentAccountId],
  );

  const createNote = useCallback(
    (text: string) => {
      if (!currentAccountId) return;
      try {
        const next = addNote(currentAccountId, text);
        setNotes(next);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not save note.",
        );
      }
    },
    [currentAccountId],
  );

  const removeNote = useCallback(
    (noteId: string) => {
      if (!currentAccountId) return;
      try {
        const next = deleteNote(currentAccountId, noteId);
        setNotes(next);
      } catch (err) {
        setError(
          err instanceof StorageError ? err.message : "Could not delete note.",
        );
      }
    },
    [currentAccountId],
  );

  const eraseAllData = useCallback(() => {
    if (!currentAccountId) return;
    try {
      eraseAccountData(currentAccountId);
      setCheckmarks({});
      setSalah([]);
      setTasks([]);
      setNotes([]);
    } catch (err) {
      setError(
        err instanceof StorageError ? err.message : "Could not erase data.",
      );
    }
  }, [currentAccountId]);

  const clearError = useCallback(() => setError(null), []);

  return {
    currentAccountId,
    currentAccount,
    accounts,
    consent,
    checkmarks,
    salah,
    tasks,
    notes,
    error,
    signIn,
    signOut,
    switchAccount,
    removeAccount,
    updateConsent,
    toggleCheckmark,
    resetCheckmarks,
    recordSalah,
    addTask,
    toggleTask,
    removeTask,
    createNote,
    removeNote,
    eraseAllData,
    clearError,
  };
}
