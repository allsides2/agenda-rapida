# Agenda Rápida

Extensão para Chrome que abre a agenda de acolhimento por profissional e turno. Clique em **M** ou **V** para consultar a manhã ou a tarde de hoje, no horário de Brasília. Clique no nome para escolher outra data.

A extensão reutiliza a aba ativa quando ela já está na seção de agendas. Antes de cada consulta, aciona **Nova Agenda**. Quando encontra uma única linha para o dia, turno, serviço, unidade e profissional escolhidos, seleciona a linha e atualiza a pesquisa após o fechamento da lista. Não marca consultas.

## Instalação local

1. Instale o Node.js 18 ou superior e baixe o projeto.
2. Copie `config.exemplo.json` para `config.local.json` e preencha os dados do ambiente autorizado. Use a origem HTTPS sem barra final e a pasta da agenda com barras no início e no fim. Informe os códigos como texto e o nome da unidade como aparece no sistema, sem o código.
3. Execute `node gerar.mjs` na pasta do projeto.
4. Em `chrome://extensions/`, ative o modo do desenvolvedor, clique em **Carregar sem compactação** e selecione a pasta `dist`.
5. Entre no sistema e abra a extensão. Após alterar a configuração, execute o comando novamente e recarregue a extensão.

Os dados de exemplo são fictícios. A integração depende das rotas, campos e botões usados em `src`. Configurar um endereço por si só não torna outros sistemas compatíveis.

Mantenha `config.local.json` e `dist/` privados. Ambos contêm dados da instalação e estão excluídos do Git. Não inclua senhas, cookies ou dados de pacientes.
