CREATE TABLE IF NOT EXISTS tamarcado_notificacoes_lembrete (
    id BIGINT NOT NULL AUTO_INCREMENT,
    usuario_id BIGINT NOT NULL,
    compromisso_id BIGINT NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    mensagem VARCHAR(512) NOT NULL,
    criada_em DATETIME NOT NULL,
    lida BOOLEAN NOT NULL DEFAULT FALSE,
    removida BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    UNIQUE KEY uk_notificacao_lembrete_compromisso (compromisso_id),
    KEY idx_notificacao_lembrete_usuario_data (usuario_id, removida, criada_em),
    CONSTRAINT fk_notificacao_lembrete_compromisso
        FOREIGN KEY (compromisso_id)
        REFERENCES tamarcado_compromissos (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
