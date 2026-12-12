import { useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, Trash2, UserPlus, Users } from 'lucide-react';
import { BalanceView } from '../components/BalanceView';
import { ExpenseForm } from '../components/ExpenseForm';
import { ExpenseList } from '../components/ExpenseList';
import { Navbar } from '../components/Navbar';
import { SummaryCards } from '../components/SummaryCards';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Input } from '../components/ui/Input';
import { useExpenses } from '../hooks/useExpenses';

export function Dashboard() {
  const {
    people,
    loading,
    error,
    refreshData,
    addPerson,
    deletePerson,
  } = useExpenses();

  const [newName, setNewName] = useState('');
  const [personError, setPersonError] = useState('');
  const [addingPerson, setAddingPerson] = useState(false);
  const [personToDelete, setPersonToDelete] = useState(null);

  const handleAddPerson = async (e) => {
    e.preventDefault();
    setPersonError('');

    const trimmed = newName.trim();
    if (!trimmed) {
      setPersonError('Please enter a name.');
      return;
    }

    setAddingPerson(true);
    try {
      await addPerson(trimmed);
      setNewName('');
    } catch (err) {
      setPersonError(err.message || 'Could not add person.');
    } finally {
      setAddingPerson(false);
    }
  };

  const handleConfirmDeletePerson = async () => {
    if (!personToDelete) return;
    setPersonError('');
    try {
      await deletePerson(personToDelete.id);
      setPersonToDelete(null);
    } catch (err) {
      setPersonError(err.message || 'Could not remove person.');
      setPersonToDelete(null);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip bg-gradient-to-br from-[#F3E6D3] via-[#EAD4B4] to-[#E2C29B]">
      {/* Vibrant ambient orbs for high-contrast frosted-glass depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 -left-20 h-96 w-96 rounded-full bg-orange-500/35 blur-3xl" />
        <div className="absolute top-1/4 -right-24 h-[28rem] w-[28rem] rounded-full bg-amber-400/45 blur-3xl" />
        <div className="absolute -bottom-24 left-1/4 h-96 w-96 rounded-full bg-rose-400/30 blur-3xl" />
        <div className="absolute bottom-10 right-1/4 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
      </div>

      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10 space-y-6 animate-fade-slide-up">
        {/* API Error Banner */}
        {error && (
          <div
            role="alert"
            className="glass-surface flex flex-col gap-3 rounded-2xl border-red-300/80 bg-red-50/85 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-bold">Could not reach the backend API</p>
                <p className="text-xs text-red-700 mt-0.5">{error}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={refreshData}>
              <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
              <span>Retry</span>
            </Button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <Card className="p-10 text-center">
            <div className="mx-auto flex flex-col items-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
              <p className="text-sm font-semibold text-stone-800">
                Loading people and expenses from MongoDB...
              </p>
            </div>
          </Card>
        ) : (
          <>
            {/* People Manager (GET/POST/DELETE /api/people) */}
            <Card>
              <CardHeader className="border-b border-stone-200/60 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle>People</CardTitle>
                      <CardDescription>
                        Add or remove people sharing expenses. Removing a person also deletes their expenses.
                      </CardDescription>
                    </div>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-orange-100/90 px-2.5 py-1 text-xs font-semibold text-orange-700">
                    {people.length} {people.length === 1 ? 'person' : 'people'}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-4">
                <form
                  onSubmit={handleAddPerson}
                  noValidate
                  className="flex flex-col gap-2.5 sm:flex-row sm:items-start"
                >
                  <div className="flex-1">
                    <Input
                      aria-label="Add a person"
                      value={newName}
                      onChange={(e) => {
                        setNewName(e.target.value);
                        if (personError) setPersonError('');
                      }}
                      placeholder="Enter a name (e.g., Aman, Yaseen, Sara)..."
                      error={personError}
                      maxLength={40}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={addingPerson}
                    className="sm:w-auto shrink-0"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{addingPerson ? 'Adding...' : 'Add Person'}</span>
                  </Button>
                </form>

                {people.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {people.map((person) => (
                      <div
                        key={person.id}
                        className="glass-subtle inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-xs font-semibold text-stone-800"
                      >
                        <Avatar
                          name={person.name}
                          colorIndex={person.colorIndex}
                          size="sm"
                        />
                        <span>{person.name}</span>
                        <button
                          type="button"
                          onClick={() => setPersonToDelete(person)}
                          aria-label={`Remove ${person.name}`}
                          title={`Remove ${person.name} and their expenses`}
                          className="rounded-full p-1 text-stone-400 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <SummaryCards />
            <BalanceView />
            <ExpenseForm />
            <ExpenseList />
          </>
        )}
      </main>

      <ConfirmDialog
        isOpen={Boolean(personToDelete)}
        title={`Remove ${personToDelete?.name || 'person'}?`}
        message={
          personToDelete
            ? `Removing "${personToDelete.name}" will also permanently delete all expenses they paid for in MongoDB.`
            : ''
        }
        confirmLabel="Remove Person"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDeletePerson}
        onCancel={() => setPersonToDelete(null)}
      />
    </div>
  );
}
