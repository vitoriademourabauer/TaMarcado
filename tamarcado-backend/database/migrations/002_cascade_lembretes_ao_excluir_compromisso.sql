DELETE n
FROM tamarcado_notificacoes_lembrete n
LEFT JOIN tamarcado_compromissos c ON c.id = n.compromisso_id
WHERE c.id IS NULL;

ALTER TABLE tamarcado_notificacoes_lembrete
    ADD CONSTRAINT fk_notificacao_lembrete_compromisso
    FOREIGN KEY (compromisso_id)
    REFERENCES tamarcado_compromissos (id)
    ON DELETE CASCADE;
