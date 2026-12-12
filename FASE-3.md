# M&H Global Travel · Gestão comercial

A prévia usa proposta-v2.html, um Worker e uma base de dados D1 com o binding DB. O site oficial continua a usar index.html. A página HTML isolada não inclui o servidor.

## Utilização

1. Abra a prévia com a conta proprietária e entre em Área da equipa.
2. Em Equipa e permissões, indique o e-mail de início de sessão e o perfil pretendido. A autorização de entrada na prévia privada é administrada separadamente. A conta fica associada ao identificador autenticado no primeiro acesso.
3. Envie uma cotação de teste com Enviar à agência. A alternativa apenas por WhatsApp não cria uma ficha.
4. Abra o pedido pela referência, atribua o consultor, escolha o estado e acrescente uma nota interna. O histórico agrupa os pedidos visíveis por número de telefone. Para números partilhados, confirme o nome no pedido original.
5. Marketing pode preparar campanhas bilingues e enviá-las para aprovação. Um administrador abre a campanha, selecciona Publicada e guarda. Para retirar uma oferta, seleccione Arquivada. A validade segue a hora de Maputo.
6. O proprietário pode suspender um perfil. Pedidos atribuídos a um perfil suspenso regressam à fila sem atribuição.

## Operação

Apenas o proprietário gere perfis. Consultores podem assumir pedidos livres e acompanhar os próprios. Marketing não tem acesso aos clientes. Os indicadores reflectem pedidos visíveis e os estados registados pela equipa. O sistema não confirma emissões nem recebe mensagens da caixa de WhatsApp.

## Desenvolvimento

Use Node.js 24. Execute `node scripts/test.mjs` na raiz para testar as operações com dados fictícios em memória. A migração inicial está em drizzle/0000_crm.sql.

O ambiente privado de alojamento mantém .openai/hosting.json com o identificador do projecto e o binding D1 DB. O ficheiro privado .openai/owner.sha256 contém o SHA-256 hexadecimal do e-mail autenticado do proprietário em minúsculas, sem espaços nas extremidades nem quebra de linha no valor de entrada. Estes ficheiros específicos da instalação ficam fora desta branch. Os cabeçalhos de identidade requerem o serviço de autenticação do alojamento. Não exponha o Worker directamente fora desse serviço.

A partir da raiz configurada, execute `bash scripts/build.sh` num checkout dedicado. Este comando recria dist. Valide com `node scripts/validate-artifact.mjs`. O fluxo de publicação da prévia aplica as migrações e publica o Worker compilado. A publicação no domínio oficial requer configuração separada e testes com contas reais autorizadas.
