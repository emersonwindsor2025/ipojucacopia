
-- Enum para papéis
CREATE TYPE public.app_role AS ENUM ('admin', 'secretaria', 'empresa', 'candidato');

-- Tabela de papéis de usuário
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Função security definer para checar papel
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Política: usuários veem seus próprios papéis, admins veem todos
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Tabela empresas
CREATE TABLE public.empresas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nome TEXT NOT NULL,
  setor TEXT,
  descricao TEXT,
  cultura JSONB,
  criado_em TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view empresas" ON public.empresas FOR SELECT USING (true);
CREATE POLICY "Empresa owner can insert" ON public.empresas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Empresa owner can update" ON public.empresas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage empresas" ON public.empresas FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Tabela candidatos
CREATE TABLE public.candidatos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nome_completo TEXT NOT NULL,
  como_chamar TEXT,
  sexo TEXT,
  data_nascimento DATE,
  telefone TEXT,
  email TEXT,
  endereco TEXT,
  escolaridade TEXT,
  cursos_tecnicos TEXT,
  situacao_atual TEXT,
  interesse_curso BOOLEAN DEFAULT false,
  quer_empreender BOOLEAN DEFAULT false,
  tem_mei BOOLEAN DEFAULT false,
  cnh TEXT,
  area_atuacao_desejada TEXT,
  idioma TEXT,
  is_pcd BOOLEAN DEFAULT false,
  canal_preferido TEXT DEFAULT 'whatsapp',
  skills TEXT[],
  video_url TEXT,
  score_geral NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'ativo',
  criado_em TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.candidatos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Candidato can view own profile" ON public.candidatos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Candidato can insert own profile" ON public.candidatos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Candidato can update own profile" ON public.candidatos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Secretaria can view all candidatos" ON public.candidatos FOR SELECT USING (public.has_role(auth.uid(), 'secretaria'));
CREATE POLICY "Admin can view all candidatos" ON public.candidatos FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Tabela vagas
CREATE TABLE public.vagas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID REFERENCES public.empresas(id) ON DELETE CASCADE NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  area TEXT,
  nivel TEXT,
  modalidade TEXT DEFAULT 'presencial',
  salario_faixa TEXT,
  perfil_tecnico JSONB,
  perfil_comportamental JSONB,
  status TEXT DEFAULT 'aberta',
  criado_em TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.vagas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view open vagas" ON public.vagas FOR SELECT USING (status = 'aberta');
CREATE POLICY "Authenticated can view all vagas" ON public.vagas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Empresa owner can insert vagas" ON public.vagas FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.empresas WHERE id = empresa_id AND user_id = auth.uid())
);
CREATE POLICY "Empresa owner can update vagas" ON public.vagas FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.empresas WHERE id = empresa_id AND user_id = auth.uid())
);
CREATE POLICY "Admin can manage vagas" ON public.vagas FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Tabela candidaturas
CREATE TABLE public.candidaturas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidato_id UUID REFERENCES public.candidatos(id) ON DELETE CASCADE NOT NULL,
  vaga_id UUID REFERENCES public.vagas(id) ON DELETE CASCADE NOT NULL,
  score_ia NUMERIC,
  etapa TEXT DEFAULT 'inscrito',
  parecer_secretaria TEXT,
  encaminhado_em TIMESTAMPTZ,
  criado_em TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.candidaturas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Candidato can view own candidaturas" ON public.candidaturas FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.candidatos WHERE id = candidato_id AND user_id = auth.uid())
);
CREATE POLICY "Candidato can insert candidatura" ON public.candidaturas FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.candidatos WHERE id = candidato_id AND user_id = auth.uid())
);
CREATE POLICY "Empresa can view candidaturas for own vagas" ON public.candidaturas FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.vagas v JOIN public.empresas e ON v.empresa_id = e.id WHERE v.id = vaga_id AND e.user_id = auth.uid())
);
CREATE POLICY "Secretaria can view all candidaturas" ON public.candidaturas FOR SELECT USING (public.has_role(auth.uid(), 'secretaria'));
CREATE POLICY "Secretaria can update candidaturas" ON public.candidaturas FOR UPDATE USING (public.has_role(auth.uid(), 'secretaria'));
CREATE POLICY "Admin can manage candidaturas" ON public.candidaturas FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Tabela notificacoes
CREATE TABLE public.notificacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  tipo TEXT,
  conteudo TEXT,
  lida BOOLEAN DEFAULT false,
  criado_em TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own notifications" ON public.notificacoes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON public.notificacoes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admin can manage notifications" ON public.notificacoes FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Trigger para criar role 'candidato' automaticamente no signup
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Default role is candidato for public signups
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'candidato')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();
