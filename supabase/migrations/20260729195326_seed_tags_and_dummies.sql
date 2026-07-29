-- Preset taste tags (40+) + local dummy auth users / profiles

insert into public.taste_tags (id, label, category, is_preset) values
  ('11111111-1111-1111-1111-000000000001', '진격의 거인', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000002', '귀멸의 칼날', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000003', '주술회전', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000004', '원피스', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000005', '나루토', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000006', '체인소맨', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000007', '스파이 패밀리', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000008', '하이큐', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000009', '블루록', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000010', '최애의 아이', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000011', '봇치 더 록', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000012', '던전밥', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000013', '프리큐어', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000014', '우마무스메', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000015', '아이돌마스터', '작품/애니', true),
  ('11111111-1111-1111-1111-000000000016', '레비', '캐릭터', true),
  ('11111111-1111-1111-1111-000000000017', '고죠 사토루', '캐릭터', true),
  ('11111111-1111-1111-1111-000000000018', '카마도 탄지로', '캐릭터', true),
  ('11111111-1111-1111-1111-000000000019', '루피', '캐릭터', true),
  ('11111111-1111-1111-1111-000000000020', '아냐 포저', '캐릭터', true),
  ('11111111-1111-1111-1111-000000000021', '이치고', '캐릭터', true),
  ('11111111-1111-1111-1111-000000000022', '전투/액션', '장르', true),
  ('11111111-1111-1111-1111-000000000023', '일상/힐링', '장르', true),
  ('11111111-1111-1111-1111-000000000024', '이세계', '장르', true),
  ('11111111-1111-1111-1111-000000000025', '로맨스', '장르', true),
  ('11111111-1111-1111-1111-000000000026', '호러', '장르', true),
  ('11111111-1111-1111-1111-000000000027', '스포츠', '장르', true),
  ('11111111-1111-1111-1111-000000000028', '아이돌', '장르', true),
  ('11111111-1111-1111-1111-000000000029', '메카', '장르', true),
  ('11111111-1111-1111-1111-000000000030', 'SF', '장르', true),
  ('11111111-1111-1111-1111-000000000031', '호쇼 마린', 'VTuber/성우', true),
  ('11111111-1111-1111-1111-000000000032', '가우르 구라', 'VTuber/성우', true),
  ('11111111-1111-1111-1111-000000000033', '아이리 카나', 'VTuber/성우', true),
  ('11111111-1111-1111-1111-000000000034', '하나모리 유메리', 'VTuber/성우', true),
  ('11111111-1111-1111-1111-000000000035', '카미야 히로시', 'VTuber/성우', true),
  ('11111111-1111-1111-1111-000000000036', '미야노 마모루', 'VTuber/성우', true),
  ('11111111-1111-1111-1111-000000000037', '젠레스 존 제로', '게임', true),
  ('11111111-1111-1111-1111-000000000038', '원신', '게임', true),
  ('11111111-1111-1111-1111-000000000039', '붕괴: 스타레일', '게임', true),
  ('11111111-1111-1111-1111-000000000040', '블루 아카이브', '게임', true),
  ('11111111-1111-1111-1111-000000000041', '페이트/그랜드 오더', '게임', true),
  ('11111111-1111-1111-1111-000000000042', '니케', '게임', true),
  ('11111111-1111-1111-1111-000000000043', '몬스터 헌터', '게임', true),
  ('11111111-1111-1111-1111-000000000044', '스플래툰', '게임', true),
  ('11111111-1111-1111-1111-000000000045', '포켓몬', '게임', true)
on conflict do nothing;

-- Dummy auth users (local/dev). Password for all: password123
-- UUIDs fixed for reproducibility
do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01'::uuid, 'dummy01@match.local', '레비덕후', '2000-03-15'::date, '서울 마포구', 'strict', 'one_to_one', array['friend','watch']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02'::uuid, 'dummy02@match.local', '고죠팬', '1998-07-22'::date, '서울 강남구', 'balanced', 'both', array['friend','event']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa03'::uuid, 'dummy03@match.local', '봇치메이트', '2001-11-02'::date, '서울 홍대/연남', 'open', 'group', array['friend']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04'::uuid, 'dummy04@match.local', '행사러', '1997-01-30'::date, '경기 성남/분당', 'balanced', 'both', array['event','friend']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa05'::uuid, 'dummy05@match.local', '같이보기요정', '1999-05-08'::date, '서울 건대/성수', 'strict', 'one_to_one', array['watch']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa06'::uuid, 'dummy06@match.local', '원신파티', '2002-09-12'::date, '부산', 'open', 'both', array['friend','watch']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa07'::uuid, 'dummy07@match.local', '성우덕', '1996-12-01'::date, '서울 종로/광화문', 'balanced', 'one_to_one', array['dating','friend']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa08'::uuid, 'dummy08@match.local', '블루록킥', '2000-08-19'::date, '인천', 'balanced', 'group', array['event']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa09'::uuid, 'dummy09@match.local', '아이돌메이트', '1998-04-25'::date, '서울 마포구', 'open', 'both', array['friend','event']::text[]),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa10'::uuid, 'dummy10@match.local', '호러같이볼사람', '1995-06-14'::date, '대구', 'strict', 'both', array['watch','friend']::text[])
    ) as t(id, email, nickname, birthdate, region, taste_openness, chat_mode, meeting_purposes)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      u.id,
      'authenticated',
      'authenticated',
      u.email,
      crypt('password123', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('nickname', u.nickname),
      now(), now(),
      '', '', '', ''
    ) on conflict (id) do nothing;

    insert into auth.identities (
      id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) values (
      u.id, u.id,
      jsonb_build_object('sub', u.id::text, 'email', u.email),
      'email', u.id::text, now(), now(), now()
    ) on conflict do nothing;

    insert into public.profiles (
      id, nickname, birthdate, region, taste_openness, chat_mode, meeting_purposes, onboarding_completed
    ) values (
      u.id, u.nickname, u.birthdate, u.region, u.taste_openness, u.chat_mode, u.meeting_purposes, true
    ) on conflict (id) do update set
      nickname = excluded.nickname,
      birthdate = excluded.birthdate,
      region = excluded.region,
      taste_openness = excluded.taste_openness,
      chat_mode = excluded.chat_mode,
      meeting_purposes = excluded.meeting_purposes,
      onboarding_completed = true;
  end loop;
end $$;

-- Assign tags to dummies (varied overlap)
insert into public.profile_tags (profile_id, tag_id) values
  -- dummy01 strict: 진격/레비/전투
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', '11111111-1111-1111-1111-000000000001'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', '11111111-1111-1111-1111-000000000016'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', '11111111-1111-1111-1111-000000000022'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', '11111111-1111-1111-1111-000000000003'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', '11111111-1111-1111-1111-000000000017'),
  -- dummy02
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02', '11111111-1111-1111-1111-000000000003'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02', '11111111-1111-1111-1111-000000000017'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02', '11111111-1111-1111-1111-000000000022'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02', '11111111-1111-1111-1111-000000000006'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02', '11111111-1111-1111-1111-000000000038'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa02', '11111111-1111-1111-1111-000000000002'),
  -- dummy03
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa03', '11111111-1111-1111-1111-000000000011'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa03', '11111111-1111-1111-1111-000000000023'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa03', '11111111-1111-1111-1111-000000000028'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa03', '11111111-1111-1111-1111-000000000015'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa03', '11111111-1111-1111-1111-000000000010'),
  -- dummy04
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04', '11111111-1111-1111-1111-000000000002'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04', '11111111-1111-1111-1111-000000000014'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04', '11111111-1111-1111-1111-000000000028'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04', '11111111-1111-1111-1111-000000000031'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04', '11111111-1111-1111-1111-000000000040'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa04', '11111111-1111-1111-1111-000000000022'),
  -- dummy05
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa05', '11111111-1111-1111-1111-000000000001'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa05', '11111111-1111-1111-1111-000000000016'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa05', '11111111-1111-1111-1111-000000000006'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa05', '11111111-1111-1111-1111-000000000026'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa05', '11111111-1111-1111-1111-000000000022'),
  -- dummy06
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa06', '11111111-1111-1111-1111-000000000038'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa06', '11111111-1111-1111-1111-000000000039'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa06', '11111111-1111-1111-1111-000000000037'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa06', '11111111-1111-1111-1111-000000000024'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa06', '11111111-1111-1111-1111-000000000012'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa06', '11111111-1111-1111-1111-000000000023'),
  -- dummy07 dating
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa07', '11111111-1111-1111-1111-000000000035'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa07', '11111111-1111-1111-1111-000000000036'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa07', '11111111-1111-1111-1111-000000000010'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa07', '11111111-1111-1111-1111-000000000025'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa07', '11111111-1111-1111-1111-000000000007'),
  -- dummy08
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa08', '11111111-1111-1111-1111-000000000009'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa08', '11111111-1111-1111-1111-000000000008'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa08', '11111111-1111-1111-1111-000000000027'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa08', '11111111-1111-1111-1111-000000000022'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa08', '11111111-1111-1111-1111-000000000004'),
  -- dummy09
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa09', '11111111-1111-1111-1111-000000000015'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa09', '11111111-1111-1111-1111-000000000028'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa09', '11111111-1111-1111-1111-000000000010'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa09', '11111111-1111-1111-1111-000000000033'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa09', '11111111-1111-1111-1111-000000000011'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa09', '11111111-1111-1111-1111-000000000014'),
  -- dummy10
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa10', '11111111-1111-1111-1111-000000000026'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa10', '11111111-1111-1111-1111-000000000006'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa10', '11111111-1111-1111-1111-000000000001'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa10', '11111111-1111-1111-1111-000000000003'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa10', '11111111-1111-1111-1111-000000000022')
on conflict do nothing;
