-- ============================================
-- Expense Split App — Supabase Schema
-- ============================================

-- Profiles (extends auth.users)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  phone text,
  avatar_url text,
  created_at timestamptz default now()
);

-- NOTE: MPIN and biometric preference are stored locally on-device via
-- expo-secure-store, never in this table or synced to the server.

alter table profiles enable row level security;

create policy "Users can view all profiles"
  on profiles for select using (true);

create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================
-- Personal Expenses (not tied to any group)
-- ============================================
create table personal_expenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  amount numeric(12,2) not null check (amount > 0),
  category text default 'Other',
  note text,
  spent_at date default current_date,
  created_at timestamptz default now()
);

alter table personal_expenses enable row level security;

create policy "Users manage own personal expenses"
  on personal_expenses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================
-- Groups
-- ============================================
create table groups (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  created_by uuid references profiles(id) on delete set null,
  invite_code text unique default substr(md5(random()::text), 1, 8),
  created_at timestamptz default now()
);

alter table groups enable row level security;

create table group_members (
  id uuid default gen_random_uuid() primary key,
  group_id uuid references groups(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  joined_at timestamptz default now(),
  unique(group_id, user_id)
);

alter table group_members enable row level security;

-- Helper: is user a member of a group
create function public.is_group_member(gid uuid)
returns boolean as $$
  select exists (
    select 1 from group_members
    where group_id = gid and user_id = auth.uid()
  );
$$ language sql security definer stable;

create policy "Members can view their groups"
  on groups for select using (is_group_member(id));

create policy "Authenticated users can create groups"
  on groups for insert with check (auth.uid() = created_by);

create policy "Creator can update group"
  on groups for update using (auth.uid() = created_by);

create policy "Members can view membership rows"
  on group_members for select using (is_group_member(group_id));

create policy "Users can join groups"
  on group_members for insert with check (auth.uid() = user_id);

create policy "Users can leave groups"
  on group_members for delete using (auth.uid() = user_id);

-- ============================================
-- Group Expenses
-- ============================================
create table group_expenses (
  id uuid default gen_random_uuid() primary key,
  group_id uuid references groups(id) on delete cascade not null,
  paid_by uuid references profiles(id) on delete set null not null,
  title text not null,
  amount numeric(12,2) not null check (amount > 0),
  category text default 'Other',
  split_type text default 'equal' check (split_type in ('equal','exact','percentage')),
  note text,
  spent_at date default current_date,
  created_at timestamptz default now()
);

alter table group_expenses enable row level security;

create policy "Members can view group expenses"
  on group_expenses for select using (is_group_member(group_id));

create policy "Members can add group expenses"
  on group_expenses for insert with check (is_group_member(group_id));

create policy "Payer can update/delete their expense"
  on group_expenses for update using (auth.uid() = paid_by);

create policy "Payer can delete their expense"
  on group_expenses for delete using (auth.uid() = paid_by);

-- Per-member share of each group expense
create table expense_shares (
  id uuid default gen_random_uuid() primary key,
  expense_id uuid references group_expenses(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  share_amount numeric(12,2) not null,
  settled boolean default false,
  unique(expense_id, user_id)
);

alter table expense_shares enable row level security;

create policy "Members can view shares in their groups"
  on expense_shares for select using (
    exists (
      select 1 from group_expenses ge
      where ge.id = expense_id and is_group_member(ge.group_id)
    )
  );

create policy "Members can insert shares in their groups"
  on expense_shares for insert with check (
    exists (
      select 1 from group_expenses ge
      where ge.id = expense_id and is_group_member(ge.group_id)
    )
  );

create policy "Users can update own share settled status"
  on expense_shares for update using (
    auth.uid() = user_id or
    exists (select 1 from group_expenses ge where ge.id = expense_id and ge.paid_by = auth.uid())
  );

-- ============================================
-- Settlements (manual "paid you back" records)
-- ============================================
create table settlements (
  id uuid default gen_random_uuid() primary key,
  group_id uuid references groups(id) on delete cascade not null,
  paid_by uuid references profiles(id) on delete cascade not null,
  paid_to uuid references profiles(id) on delete cascade not null,
  amount numeric(12,2) not null check (amount > 0),
  note text,
  settled_at timestamptz default now()
);

alter table settlements enable row level security;

create policy "Members can view settlements"
  on settlements for select using (is_group_member(group_id));

create policy "Members can record settlements"
  on settlements for insert with check (is_group_member(group_id));

-- ============================================
-- Indexes
-- ============================================
create index idx_personal_expenses_user on personal_expenses(user_id, spent_at desc);
create index idx_group_members_group on group_members(group_id);
create index idx_group_members_user on group_members(user_id);
create index idx_group_expenses_group on group_expenses(group_id, spent_at desc);
create index idx_expense_shares_expense on expense_shares(expense_id);
create index idx_expense_shares_user on expense_shares(user_id);
create index idx_settlements_group on settlements(group_id);
