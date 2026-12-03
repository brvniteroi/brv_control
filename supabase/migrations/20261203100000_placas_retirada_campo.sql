-- =====================================================================
-- Placas: "Retirar placa" no app de campo (2026-12-03, pedido do usuário).
--
-- Antes, a placa retirada em campo só aparecia no sistema quando o escritório a cadastrava na loja
-- (Placas > Nova placa > Retirada pela equipe de campo). Entre a retirada e o cadastro ela não estava em lugar nenhum.
-- Agora o técnico registra a retirada na atividade (como o "Recolher equipamento" da Oficina):
--   - etapa nova `em_transito` (primeira coluna do quadro das Placas). A placa nasce nela, já com número OS-DDMMAA-NNN,
--     ligada à OS e ao cliente da atividade, com o técnico como quem retirou;
--   - o escritório confirma a chegada movendo para Entrada (único destino possível a partir de Em trânsito);
--   - nenhuma placa volta para Em trânsito pela tela;
--   - `placa_retirar` (técnico da atividade; atividade a caminho, em execução ou concluída), `placas_da_atividade`
--     (o que já foi retirado nessa atividade) e `placa_retirada_foto` (fotos do técnico, só enquanto Em trânsito).
-- O técnico continua sem acesso direto às tabelas das placas (RLS só admin/escritório): tudo pelas funções.
--
-- Refaz `board_orders_preenche` (igual à 20261111110000, mais a etapa inicial) e `board_orders_regras`
-- (igual à 20261112100000, mais as regras de Em trânsito).
--
-- Colar no SQL Editor do Supabase (tudo numa transação: se der erro, nada é aplicado).
-- =====================================================================
BEGIN;

ALTER TABLE public.board_orders DROP CONSTRAINT IF EXISTS board_orders_status_check;
ALTER TABLE public.board_orders ADD CONSTRAINT board_orders_status_check CHECK (status IN (
  'em_transito', 'entrada', 'diagnostico', 'aguardando_peca', 'em_reparo', 'teste', 'pronto', 'entregue', 'sem_conserto'
));

CREATE OR REPLACE FUNCTION public.board_orders_preenche()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  o public.board_orders%ROWTYPE;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    -- Pela tela: nasce em "entrada" (ou "em_transito" quando vem de placa_retirar), com número, token e data do servidor
    NEW.board_number := public.board_next_number();
    NEW.public_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    NEW.status := CASE WHEN coalesce(current_setting('board.retirada_campo', TRUE), '') = '1' THEN 'em_transito' ELSE 'entrada' END;
    NEW.created_at := NOW();
    NEW.stage_changed_at := NOW();
    NEW.finished_at := NULL;
    NEW.archived := FALSE;
    NEW.archived_at := NULL;
    NEW.cancelled_entry := FALSE;
    NEW.cancel_reason := NULL;
    NEW.unrepaired_reason := NULL;
    NEW.created_by := auth.uid();
    NEW.quote_status := 'nao_feito';
    NEW.quote_amount := NULL;
    NEW.quote_technical_opinion := NULL;
    NEW.quote_sent_at := NULL;
    NEW.quote_responded_at := NULL;
    NEW.quote_response_channel := NULL;
    NEW.quote_response_notes := NULL;
    NEW.quote_responded_by := NULL;
    IF NEW.is_warranty THEN
      IF NEW.warranty_origin_id IS NULL THEN
        RAISE EXCEPTION 'Escolha a placa original do retorno em garantia.' USING ERRCODE = '23514';
      END IF;
      SELECT * INTO o FROM public.board_orders WHERE id = NEW.warranty_origin_id;
      IF NOT FOUND OR o.cancelled_entry OR o.status <> 'entregue' OR o.finished_at IS NULL THEN
        RAISE EXCEPTION 'A placa original do retorno em garantia precisa estar entregue.' USING ERRCODE = '23514';
      END IF;
      IF o.finished_at + INTERVAL '90 days' < NOW() THEN
        RAISE EXCEPTION 'A garantia da placa % venceu em %. Registre como placa normal, com orçamento.',
          o.board_number, to_char(o.finished_at + INTERVAL '90 days', 'DD/MM/YYYY') USING ERRCODE = '23514';
      END IF;
    ELSE
      NEW.warranty_origin_id := NULL;
    END IF;
  ELSIF NEW.board_number IS NULL OR btrim(NEW.board_number) = '' THEN
    NEW.board_number := public.board_next_number();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.board_orders_preenche() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.board_orders_regras()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_final_old BOOLEAN := OLD.status IN ('entregue', 'sem_conserto');
  v_final_new BOOLEAN := NEW.status IN ('entregue', 'sem_conserto');
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;          -- script (importador): sem regras de etapa
  END IF;

  IF NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.board_number IS DISTINCT FROM OLD.board_number THEN
    RAISE EXCEPTION 'O número e a data de entrada da placa não mudam.' USING ERRCODE = '42501';
  END IF;
  IF NEW.public_token IS DISTINCT FROM OLD.public_token AND coalesce(current_setting('board.novo_link', TRUE), '') <> '1' THEN
    RAISE EXCEPTION 'O link de acompanhamento só muda por "Gerar novo link".' USING ERRCODE = '42501';
  END IF;

  -- Finalizada: só arquivar; reabrir é do administrador
  IF v_final_old THEN
    IF NEW.status = OLD.status THEN
      IF (to_jsonb(NEW) - 'archived' - 'archived_at' - 'updated_at')
         IS DISTINCT FROM (to_jsonb(OLD) - 'archived' - 'archived_at' - 'updated_at') THEN
        RAISE EXCEPTION 'Placa finalizada: só pode ser arquivada, ou reaberta pelo administrador.' USING ERRCODE = '42501';
      END IF;
    ELSIF NOT public.eh_admin() THEN
      RAISE EXCEPTION 'Só o administrador reabre uma placa finalizada.' USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Garantia não tem orçamento
  IF NEW.is_warranty AND (
       NEW.quote_amount IS DISTINCT FROM OLD.quote_amount
       OR NEW.quote_status IS DISTINCT FROM OLD.quote_status
       OR NEW.quote_sent_at IS DISTINCT FROM OLD.quote_sent_at) THEN
    RAISE EXCEPTION 'Retorno em garantia não tem orçamento.' USING ERRCODE = '23514';
  END IF;

  -- Orçamento enviado: precisa de valor e de parecer
  IF NEW.quote_status = 'enviado' AND (OLD.quote_status IS DISTINCT FROM 'enviado' OR NEW.quote_sent_at IS DISTINCT FROM OLD.quote_sent_at) THEN
    IF coalesce(NEW.quote_amount, 0) <= 0 OR char_length(btrim(coalesce(NEW.quote_technical_opinion, ''))) = 0 THEN
      RAISE EXCEPTION 'Registre o valor e o parecer técnico antes de enviar o orçamento.' USING ERRCODE = '23514';
    END IF;
    NEW.quote_sent_at := NOW();
  END IF;

  -- Resposta do cliente: canal obrigatório; data e autor vêm do servidor
  IF NEW.quote_status IN ('aprovado', 'recusado') AND NEW.quote_status IS DISTINCT FROM OLD.quote_status THEN
    IF NEW.quote_response_channel IS NULL THEN
      RAISE EXCEPTION 'Informe por onde o cliente respondeu ao orçamento.' USING ERRCODE = '23514';
    END IF;
    IF coalesce(NEW.quote_amount, 0) <= 0 THEN
      RAISE EXCEPTION 'Registre o valor do orçamento antes da resposta do cliente.' USING ERRCODE = '23514';
    END IF;
    NEW.quote_responded_at := NOW();
    NEW.quote_responded_by := auth.uid();
  END IF;

  -- Placa sem defeito: só na Entrada/Diagnóstico, indo direto para Pronto, com o valor da avaliação (garantia não cobra)
  IF NEW.no_defect_found AND NOT OLD.no_defect_found THEN
    IF OLD.status NOT IN ('entrada', 'diagnostico') THEN
      RAISE EXCEPTION 'Só marque "Placa sem defeito" na Entrada ou no Diagnóstico.' USING ERRCODE = '23514';
    END IF;
    IF NEW.status <> 'pronto' THEN
      RAISE EXCEPTION 'A placa sem defeito segue direto para Pronto.' USING ERRCODE = '23514';
    END IF;
    IF NOT NEW.is_warranty AND coalesce(NEW.quote_amount, 0) <= 0 THEN
      RAISE EXCEPTION 'Informe o valor da avaliação em bancada.' USING ERRCODE = '23514';
    END IF;
  END IF;

  -- Mudança de etapa
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    -- (reabrir placa arquivada = admin desarquiva na mesma alteração)
    IF OLD.cancelled_entry OR (OLD.archived AND NEW.archived) THEN
      RAISE EXCEPTION 'Placa cancelada ou arquivada não muda de etapa.' USING ERRCODE = '42501';
    END IF;
    -- Em trânsito (retirada no app de campo): só sai para Entrada (chegada na loja) e ninguém volta para ela
    IF NEW.status = 'em_transito' THEN
      RAISE EXCEPTION 'A placa só fica Em trânsito quando o técnico registra a retirada no app.' USING ERRCODE = '23514';
    END IF;
    IF OLD.status = 'em_transito' AND NEW.status <> 'entrada' THEN
      RAISE EXCEPTION 'Confirme a chegada da placa na loja (Entrada) antes de seguir.' USING ERRCODE = '23514';
    END IF;
    IF NEW.status IN ('aguardando_peca', 'em_reparo', 'teste', 'pronto', 'entregue')
       AND NEW.quote_status <> 'aprovado' AND NOT NEW.is_warranty
       AND NOT (NEW.no_defect_found AND NEW.status IN ('pronto', 'entregue')) THEN
      IF NEW.quote_status = 'recusado' THEN
        RAISE EXCEPTION 'O cliente recusou o orçamento: finalize como "Sem Conserto / Devolvido".' USING ERRCODE = '23514';
      END IF;
      RAISE EXCEPTION 'Registre a aprovação do orçamento antes de seguir para o conserto.' USING ERRCODE = '23514';
    END IF;
    IF NEW.status = 'entregue' AND OLD.status <> 'pronto' THEN
      RAISE EXCEPTION 'Só uma placa pronta pode ser entregue.' USING ERRCODE = '23514';
    END IF;
    IF NEW.status = 'sem_conserto' AND char_length(btrim(coalesce(NEW.unrepaired_reason, ''))) = 0 THEN
      RAISE EXCEPTION 'Informe o motivo de finalizar sem conserto.' USING ERRCODE = '23514';
    END IF;

    -- Voltou para a bancada: a marca "sem defeito" não vale mais (o fluxo normal de orçamento volta)
    IF NEW.status IN ('entrada', 'diagnostico') THEN
      NEW.no_defect_found := FALSE;
    END IF;

    NEW.stage_changed_at := NOW();
    IF v_final_new THEN
      NEW.finished_at := least(coalesce(NEW.finished_at, NOW()), NOW());
      IF NEW.finished_at < OLD.created_at THEN
        RAISE EXCEPTION 'A saída não pode ser antes da entrada da placa.' USING ERRCODE = '23514';
      END IF;
    ELSE
      NEW.finished_at := NULL;
      NEW.unrepaired_reason := NULL;
    END IF;
  END IF;

  -- Cancelar e arquivar
  IF NEW.cancelled_entry AND NOT OLD.cancelled_entry THEN
    IF char_length(btrim(coalesce(NEW.cancel_reason, ''))) = 0 THEN
      RAISE EXCEPTION 'Informe o motivo do cancelamento da entrada.' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.archived AND NOT OLD.archived THEN
    NEW.archived_at := NOW();
  ELSIF NOT NEW.archived THEN
    NEW.archived_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.board_orders_regras() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------
-- App de campo: o técnico registra a placa que está levando
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.placa_retirar(p_task_id UUID, p_placa JSONB)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_eu UUID := public.meu_colaborador_id();
  v_tarefa RECORD;
  v_tipo TEXT := nullif(btrim(coalesce(p_placa->>'equipment_type', '')), '');
  v_marca TEXT := nullif(btrim(coalesce(p_placa->>'brand_model', '')), '');
  v_codigo TEXT := nullif(btrim(coalesce(p_placa->>'board_code', '')), '');
  v_defeito TEXT := nullif(btrim(coalesce(p_placa->>'reported_defect', '')), '');
  v_id UUID;
BEGIN
  IF v_eu IS NULL THEN
    RAISE EXCEPTION 'Só o técnico da atividade registra a retirada.' USING ERRCODE = '42501';
  END IF;
  SELECT t.id, t.status, so.id AS os_id, so.customer_id, c.document, c.person_type, a.city
    INTO v_tarefa
    FROM public.tasks t
    JOIN public.service_orders so ON so.id = t.service_order_id
    JOIN public.customers c ON c.id = so.customer_id
    LEFT JOIN public.customer_addresses a ON a.id = so.address_id
   WHERE t.id = p_task_id AND t.employee_id = v_eu;
  IF v_tarefa.id IS NULL THEN
    RAISE EXCEPTION 'Atividade não encontrada.' USING ERRCODE = '42501';
  END IF;
  IF v_tarefa.status NOT IN ('em_deslocamento', 'em_execucao', 'concluida') THEN
    RAISE EXCEPTION 'Inicie a atividade antes de registrar a retirada.' USING ERRCODE = '23514';
  END IF;
  IF v_marca IS NULL THEN
    RAISE EXCEPTION 'Informe a marca e o modelo do aparelho.' USING ERRCODE = '23514';
  END IF;
  IF v_codigo IS NULL THEN
    RAISE EXCEPTION 'Informe o código da placa.' USING ERRCODE = '23514';
  END IF;
  IF v_defeito IS NULL THEN
    RAISE EXCEPTION 'Descreva o defeito.' USING ERRCODE = '23514';
  END IF;

  PERFORM set_config('board.retirada_campo', '1', TRUE);
  INSERT INTO public.board_orders (
    customer_id, service_order_id, customer_kind, customer_city, customer_document, customer_person_type,
    equipment_type, brand_model, board_code, peripherals, reported_defect, error_code, pickup_employee_id
  ) VALUES (
    v_tarefa.customer_id, v_tarefa.os_id, 'final', v_tarefa.city, v_tarefa.document, coalesce(v_tarefa.person_type, 'PF'),
    coalesce(v_tipo, 'Split Inverter'), v_marca, v_codigo,
    nullif(btrim(coalesce(p_placa->>'peripherals', '')), ''), v_defeito,
    nullif(btrim(coalesce(p_placa->>'error_code', '')), ''), v_eu
  ) RETURNING id INTO v_id;
  PERFORM set_config('board.retirada_campo', '', TRUE);
  RETURN v_id;
END;
$$;

-- Placas já retiradas nesta atividade (só o técnico dela ou o escritório)
CREATE OR REPLACE FUNCTION public.placas_da_atividade(p_task_id UUID)
RETURNS TABLE (id UUID, board_number TEXT, status TEXT, equipment_type TEXT, brand_model TEXT, board_code TEXT, cancelled_entry BOOLEAN)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_os UUID;
BEGIN
  SELECT t.service_order_id INTO v_os FROM public.tasks t
   WHERE t.id = p_task_id AND (t.employee_id = public.meu_colaborador_id() OR public.eh_escritorio());
  IF v_os IS NULL THEN
    RETURN;
  END IF;
  RETURN QUERY
  SELECT b.id, b.board_number, b.status, b.equipment_type, b.brand_model, b.board_code, b.cancelled_entry
    FROM public.board_orders b
   WHERE b.service_order_id = v_os
   ORDER BY b.created_at;
END;
$$;

-- Foto da retirada: só o técnico que retirou, enquanto a placa está Em trânsito
CREATE OR REPLACE FUNCTION public.placa_retirada_foto(p_board_order_id UUID, p_url TEXT, p_file_name TEXT)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_id UUID;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.board_orders b
     WHERE b.id = p_board_order_id AND b.status = 'em_transito' AND NOT b.cancelled_entry
       AND b.pickup_employee_id = public.meu_colaborador_id()
  ) THEN
    RAISE EXCEPTION 'Só o técnico que retirou a placa anexa fotos, antes de ela chegar à loja.' USING ERRCODE = '42501';
  END IF;
  IF p_url IS NULL OR p_url !~ '^https://' THEN
    RAISE EXCEPTION 'Endereço da foto inválido.' USING ERRCODE = '23514';
  END IF;
  INSERT INTO public.board_photos (board_order_id, category, public_url, file_name, caption)
  VALUES (p_board_order_id, 'antes', p_url, p_file_name, 'Foto da retirada no cliente')
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY['placa_retirar(uuid, jsonb)', 'placas_da_atividade(uuid)', 'placa_retirada_foto(uuid, text, text)'] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
END $$;

COMMIT;
