import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { MIN_GROUP_MEMBERS } from '../utils/calculations';
import { loadProfile, saveContact, searchDirectory } from '../utils/profileStorage';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';

const SAMPLE_NAMES = ['Yaseen', 'Ahmed', 'Ali', 'Sara', 'Zoya', 'Omar'];
export function GroupSetup() {
  const { groups, createGroup, cancelNewGroup } = useExpenses();
  const savedProfile = useMemo(() => loadProfile(), []);

  const [groupName, setGroupName] = useState('Daily & Shared Expenses');
  const [memberInputs, setMemberInputs] = useState(() => [
    {
      name: savedProfile.name || '',
      username: savedProfile.username || '',
      phone: savedProfile.phone || '',
    },
    { name: '', username: '', phone: '' },
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  const searchResults = useMemo(() => searchDirectory(searchQuery), [searchQuery]);

  const handleMemberChange = (index, value) => {
    setMemberInputs((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], name: value };
      return next;
    });
    setFieldErrors((prev) => {
      if (!prev[index]) return prev;
      const next = { ...prev };
      delete next[index];
      return next;
    });
    if (formError) setFormError('');
  };

  const handleAddMemberSlot = () => {
    setMemberInputs((prev) => [...prev, { name: '', username: '', phone: '' }]);
  };

  const handleAddSearchedUser = (foundUser) => {
    setFormError('');
    const alreadyAdded = memberInputs.some(
      (m) => m.name.trim().toLowerCase() === foundUser.name.trim().toLowerCase()
    );
    if (alreadyAdded) {
      setFormError(`${foundUser.name} is already in this group.`);
      return;
    }

    const emptyIndex = memberInputs.findIndex((m) => !m.name.trim());
    const memberObj = {
      name: foundUser.name,
      username: foundUser.username || '',
      phone: foundUser.phone || '',
    };

    if (emptyIndex !== -1) {
      setMemberInputs((prev) => {
        const next = [...prev];
        next[emptyIndex] = memberObj;
        return next;
      });
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[emptyIndex];
        return next;
      });
    } else {
      setMemberInputs((prev) => [...prev, memberObj]);
    }

    setSearchQuery('');
  };

  const handleRemoveMember = (index) => {
    if (memberInputs.length <= MIN_GROUP_MEMBERS) return;
    setMemberInputs((prev) => prev.filter((_, i) => i !== index));
    setFieldErrors({});
    setFormError('');
  };

  const validateAndSubmit = (e) => {
    e.preventDefault();
    const errors = {};
    const seenNames = new Map();

    memberInputs.forEach((member, idx) => {
      const name = member.name.trim();
      if (!name) {
        errors[idx] = 'Please enter a member name.';
        return;
      }
      const normalized = name.toLowerCase();
      if (seenNames.has(normalized)) {
        errors[idx] = 'Duplicate name. Each member needs a unique name.';
        const firstIdx = seenNames.get(normalized);
        if (!errors[firstIdx]) {
          errors[firstIdx] = 'Duplicate name. Each member needs a unique name.';
        }
      } else {
        seenNames.set(normalized, idx);
      }
    });

    if (memberInputs.length < MIN_GROUP_MEMBERS) {
      setFormError(`Please add at least ${MIN_GROUP_MEMBERS} members to continue.`);
      return;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please fix the highlighted member names before starting.');
      return;
    }

    const cleanedMembers = memberInputs.map((m) => ({
      ...m,
      name: m.name.trim(),
    }));
    cleanedMembers.forEach(saveContact);

    createGroup({
      name: groupName,
      members: cleanedMembers,
    });
  };

  return (
    <div className="mx-auto w-full max-w-lg animate-fade-slide-up">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-md shadow-orange-600/20">
          <Sparkles className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
          Create an expense group
        </h1>
        <p className="mt-1.5 text-sm text-stone-600">
          Track daily expenses, trips, dining out, or shared bills with 2 or more people.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-stone-200/60 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Group Members</CardTitle>
              <CardDescription>
                Search saved contacts or type names directly.
              </CardDescription>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100/90 px-2.5 py-1 text-xs font-semibold text-orange-700">
              <Users className="h-3.5 w-3.5" />
              {memberInputs.length} members
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={validateAndSubmit} noValidate className="space-y-5">
            <Input
              label="Group Name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g., Daily Expenses, Weekend Trip, Flat 4B"
              maxLength={40}
            />

            <div className="glass-subtle rounded-xl p-3.5 space-y-2.5">
              <div className="relative">
                <Input
                  label="Find a Member"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by @username, phone number, or name..."
                  inputClassName="pl-10"
                />
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                />
              </div>

              {searchQuery.trim() && (
                <div className="space-y-1.5 pt-1">
                  {searchResults.length === 0 ? (
                    <p className="text-xs text-stone-500 px-1">
                      No matching saved contact found. You can still type their name below.
                    </p>
                  ) : (
                    <ul className="space-y-1.5" aria-label="Matching contacts">
                      {searchResults.map((result) => (
                        <li key={result.id}>
                          <button
                            type="button"
                            onClick={() => handleAddSearchedUser(result)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-white/85 px-3 py-2 text-left transition-all hover:border-orange-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Avatar name={result.name} colorIndex={0} size="sm" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-stone-900">
                                  {result.name}
                                </p>
                                <p className="truncate text-[11px] text-stone-500">
                                  {result.username ? `@${result.username}` : 'Saved contact'}
                                  {result.phone ? ` • ${result.phone}` : ''}
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600/10 px-2 py-1 text-[11px] font-semibold text-blue-700">
                              <UserPlus className="h-3 w-3" />
                              Add
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-stone-700">Members</span>
                <span className="text-xs text-stone-500">
                  Min {MIN_GROUP_MEMBERS} • No max limit
                </span>
              </div>

              <div className="space-y-2.5">
                {memberInputs.map((member, index) => (
                  <div key={index} className="flex items-start gap-2.5">
                    <div className="pt-0.5">
                      <Avatar
                        name={member.name.trim() || `P${index + 1}`}
                        colorIndex={index}
                        size="md"
                      />
                    </div>
                    <div className="flex-1">
                      <Input
                        aria-label={`Member ${index + 1} name`}
                        value={member.name}
                        onChange={(e) => handleMemberChange(index, e.target.value)}
                        placeholder={`Person ${index + 1} (e.g., ${
                          SAMPLE_NAMES[index % SAMPLE_NAMES.length]
                        })`}
                        error={fieldErrors[index]}
                        helperText={
                          member.username
                            ? `@${member.username}${member.phone ? ` • ${member.phone}` : ''}`
                            : undefined
                        }
                        maxLength={32}
                      />
                    </div>
                    {memberInputs.length > MIN_GROUP_MEMBERS && (
                      <Button
                        type="button"
                        variant="dangerGhost"
                        size="icon"
                        onClick={() => handleRemoveMember(index)}
                        aria-label={`Remove member ${index + 1}`}
                        className="mt-0.5 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddMemberSlot}
                  className="w-full border-dashed"
                >
                  <Plus className="h-4 w-4 text-blue-600" />
                  Add Member
                </Button>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {formError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row">
              {groups.length > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={cancelNewGroup}
                  className="sm:w-auto"
                >
                  <ArrowLeft className="h-4 w-4 text-blue-600" />
                  <span>Back</span>
                </Button>
              )}
              <Button type="submit" size="lg" className="w-full flex-1">
                <span>Start Expense Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
