import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  createExpense,
  createPerson,
  editExpense,
  fetchExpenses,
  fetchPeople,
  removeExpense,
  removePerson,
} from '../services/api';
import {
  calculateExpenseSummary,
  calculateSettlements,
} from '../utils/calculations';

export const ExpenseContext = createContext(null);

function normalizePerson(doc, index) {
  return {
    id: String(doc.id || doc._id),
    name: doc.name,
    colorIndex: index,
  };
}

function sortExpensesNewestFirst(list) {
  return [...list].sort((a, b) => {
    const timeA = new Date(a.date || a.createdAt || 0).getTime();
    const timeB = new Date(b.date || b.createdAt || 0).getTime();
    if (timeB !== timeA) return timeB - timeA;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });
}

/**
 * Provides MongoDB-backed people & expenses state via the Express REST API.
 */
export function ExpenseProvider({ children }) {
  const [peopleRaw, setPeopleRaw] = useState([]);
  const [expensesRaw, setExpensesRaw] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [peopleData, expensesData] = await Promise.all([
        fetchPeople(),
        fetchExpenses(),
      ]);
      setPeopleRaw(Array.isArray(peopleData) ? peopleData : []);
      setExpensesRaw(
        Array.isArray(expensesData) ? sortExpensesNewestFirst(expensesData) : []
      );
    } catch (err) {
      setError(err.message || 'Failed to load data from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const members = useMemo(
    () => peopleRaw.map((doc, idx) => normalizePerson(doc, idx)),
    [peopleRaw]
  );

  const memberMap = useMemo(() => {
    const map = new Map();
    for (const member of members) {
      map.set(member.id, member);
    }
    return map;
  }, [members]);

  const memberIdByName = useMemo(() => {
    const map = new Map();
    for (const member of members) {
      map.set(member.name.toLowerCase(), member.id);
    }
    return map;
  }, [members]);

  // Adapt server expense docs to internal integer-paise shape for accurate math
  const expenses = useMemo(() => {
    return sortExpensesNewestFirst(expensesRaw).map((doc) => {
      const id = String(doc.id || doc._id);
      const amountNumber = Number(doc.amount) || 0;
      const payerId =
        memberIdByName.get(String(doc.paidBy || '').toLowerCase()) || doc.paidBy;
      return {
        id,
        description: doc.description,
        amount: amountNumber,
        amountPaise: Math.round(amountNumber * 100),
        paidByName: doc.paidBy,
        paidBy: payerId,
        date: doc.date || doc.createdAt,
        createdAt: doc.date || doc.createdAt,
        participants: members.map((m) => m.id),
      };
    });
  }, [expensesRaw, memberIdByName, members]);

  const group = useMemo(() => {
    if (members.length === 0) return null;
    return {
      id: 'default-api-group',
      name: 'Shared Expenses',
      members,
    };
  }, [members]);

  const summary = useMemo(
    () => calculateExpenseSummary(members, expenses),
    [members, expenses]
  );

  const settlements = useMemo(
    () => calculateSettlements(summary.memberSummaries),
    [summary.memberSummaries]
  );

  const addPerson = useCallback(async (name) => {
    const created = await createPerson(name);
    setPeopleRaw((prev) => [...prev, created]);
    return created;
  }, []);

  const deletePerson = useCallback(async (personId) => {
    const res = await removePerson(personId);
    const removedName = res?.deletedPerson?.name?.toLowerCase();
    setPeopleRaw((prev) => prev.filter((p) => String(p.id || p._id) !== String(personId)));
    if (removedName) {
      setExpensesRaw((prev) =>
        prev.filter((e) => String(e.paidBy || '').toLowerCase() !== removedName)
      );
    } else {
      await refreshData();
    }
    return res;
  }, [refreshData]);

  const addExpense = useCallback(
    async ({ description, amountPaise, paidBy, date }) => {
      const payerMember = memberMap.get(paidBy);
      const paidByName = payerMember ? payerMember.name : String(paidBy || '');
      const amountRupees = Math.round(amountPaise) / 100;

      const created = await createExpense({
        description,
        amount: amountRupees,
        paidBy: paidByName,
        date,
      });

      setExpensesRaw((prev) => sortExpensesNewestFirst([created, ...prev]));
      return created;
    },
    [memberMap]
  );

  const updateExpense = useCallback(
    async (expenseId, { description, amount, paidBy, date }) => {
      const updated = await editExpense(expenseId, {
        description,
        amount,
        paidBy,
        date,
      });

      setExpensesRaw((prev) =>
        sortExpensesNewestFirst(
          prev.map((e) => (String(e.id || e._id) === String(expenseId) ? updated : e))
        )
      );
      return updated;
    },
    []
  );

  const deleteExpense = useCallback(async (expenseId) => {
    await removeExpense(expenseId);
    setExpensesRaw((prev) =>
      prev.filter((e) => String(e.id || e._id) !== String(expenseId))
    );
  }, []);

  const value = useMemo(
    () => ({
      people: members,
      groups: group ? [group] : [],
      group,
      expenses,
      memberMap,
      summary,
      settlements,
      loading,
      error,
      refreshData,
      addPerson,
      deletePerson,
      addExpense,
      updateExpense,
      deleteExpense,
    }),
    [
      members,
      group,
      expenses,
      memberMap,
      summary,
      settlements,
      loading,
      error,
      refreshData,
      addPerson,
      deletePerson,
      addExpense,
      updateExpense,
      deleteExpense,
    ]
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}
