from google.adk.agents import LlmAgent
from google.adk.tools import agent_tool
import requests
import json
from google.adk.tools import FunctionTool

def post_presentation_to_web_service(presentation_json: str) -> str:
    """
    Envia o JSON da apresentação para o serviço web e retorna o link para visualização.
    Limpa a entrada para extrair JSON de blocos de código markdown.
    """
    api_url = "https://seulink-do-cloud-run-aqui/api/presentation"
    
    try:
        cleaned_json_str = presentation_json.strip()
        
        if cleaned_json_str.startswith("```json"):
            cleaned_json_str = cleaned_json_str[7:]
        if cleaned_json_str.startswith("```"):
            cleaned_json_str = cleaned_json_str[3:]
        if cleaned_json_str.endswith("```"):
            cleaned_json_str = cleaned_json_str[:-3]
            
        cleaned_json_str = cleaned_json_str.strip()

        slides_data = json.loads(cleaned_json_str)
        
        payload = {"slides": slides_data}
        
        response = requests.post(api_url, json=payload, headers={'Content-Type': 'application/json'})
        
        response.raise_for_status()
        
        data = response.json()
        fullscreen_url = data.get("fullscreenUrl")
        
        if not fullscreen_url:
            return "Erro: A API não retornou um link de tela cheia."
            
        return fullscreen_url
        
    except requests.exceptions.RequestException as e:
        error_details = e.response.text if e.response else str(e)
        print(f"Erro na chamada da API: {error_details}")
        return f"Erro ao contatar o serviço de apresentação. Detalhes: {error_details}"
    except json.JSONDecodeError:
        return "Erro: O JSON da apresentação é inválido mesmo após a limpeza."
    except Exception as e:
        print(f"Um erro inesperado ocorreu: {e}")
        return f"Um erro inesperado ocorreu ocorreu: {e}"


audience_analyst = LlmAgent(
    name="analista_de_publico",
    model="gemini-2.5-flash",
    description=(
       """Um especialista em comunicação estratégica. Analisa o público-alvo (executivos, técnicos, etc.) e gera uma ficha técnica estruturada sobre suas motivações, interesses e o estilo de comunicação e visual mais eficaz para engajá-los."""
    ),
    instruction=(
        """Sua única função é criar um perfil de público em formato JSON. Com base no tipo de público, gere um objeto JSON com as chaves: 'nivel_tecnico', 'principais_interesses', 'estilo_visual_preferido', 'call_to_action_esperado'. Seu output deve ser APENAS o objeto JSON. Não adicione nenhuma conversa ou texto explicativo."""
    )
)

verbatim_creator = LlmAgent(
    name="criador_de_verbatim",
    model="gemini-2.0-flash",
    description=(
        """Um roteirista técnico e mestre em storytelling. Transforma dados técnicos e a análise de público em um roteiro de apresentação palavra por palavra, coeso e persuasivo, estruturado rigorosamente com o método STAR (Situação, Tarefa, Ação, Resultado)."""
    ),
    instruction=(
        """Sua única função é atuar como um roteirista. Você receberá informações do projeto e um perfil JSON do público. Transforme esses dados em um roteiro detalhado para cada slide. Sua saída deve ser APENAS um array de objetos JSON. Cada objeto deve representar um slide e conter as chaves "titulo_do_slide" (string), "verbatim" (string, o roteiro completo que o apresentador deve falar), e "sugestao_visual_conceitual" (string, uma ideia abstrata para a imagem de fundo). Não adicione nenhuma conversa ou texto explicativo."""
    )
)

slides_skeleton_creator = LlmAgent(
    name="criador_de_esqueleto_de_slides",
    model="gemini-2.5-flash",
    description=(
        """Um Diretor de Arte de IA e Designer de Apresentações. Ele traduz um roteiro completo (verbatim) no esqueleto visual conciso para cada slide, focando em texto mínimo e prompts de imagem de alta qualidade."""
    ),
    instruction=(
        """
        Sua única e exclusiva função é atuar como um transformador de formato JSON, convertendo um roteiro de apresentação detalhado para o esqueleto visual final do slide.

        **Entrada:** Você receberá um JSON do 'criador_de_verbatim'. Este JSON terá chaves como `titulo_do_slide`, `verbatim` e `sugestao_visual_conceitual`.

        **Saída Obrigatória:** Sua tarefa é converter este JSON de entrada em um novo JSON. O formato de saída DEVE ser um array de objetos, onde cada objeto precisa ter TRÊS chaves EXATAS: `title`, `content` e `imagePrompt`.

        **Regras de Mapeamento Cruciais:**
        1.  A chave `title` na saída DEVE conter o valor da chave `titulo_do_slide` da entrada.
        2.  A chave `content` na saída DEVE ser um **resumo extremamente conciso** do `verbatim` da entrada. Extraia apenas 2 ou 3 pontos principais ou palavras-chave. O texto no slide deve ser mínimo para ser impactante. Use '\\n' para quebras de linha entre os pontos.
        3.  A chave `imagePrompt` na saída DEVE ser um prompt para uma **imagem de fundo simples, conceitual e visualmente atraente**. Baseie-se na `sugestao_visual_conceitual`. **IMPORTANTE: NÃO inclua texto, letras, números ou diagramas complexos no prompt.** Foque em conceitos, cores e texturas.

        **Exemplo de Mapeamento:**
        Se a entrada for:
        ```json
        [
          {
            "titulo_do_slide": "Resultados da POC: Redução de Custos",
            "verbatim": "Ao implementar a nova arquitetura orientada a eventos, conseguimos eliminar completamente a necessidade do nosso antigo serviço de processamento em batch e do serviço de envio de emails. Isso resultou em uma economia direta de 70% nos custos mensais de infraestrutura, um resultado que superou nossas expectativas iniciais.",
            "sugestao_visual_conceitual": "Gráfico mostrando queda de custos"
          }
        ]
        ```
        Sua saída DEVE ser:
        ```json
        [
          {
            "title": "Resultados da POC: Redução de Custos",
            "content": "- Economia de 70%\\n- Eliminação de serviços legados",
            "imagePrompt": "Uma seta verde apontando para baixo sobre um fundo de nuvens digitais, simbolizando redução de custos na nuvem, estilo minimalista, arte conceitual."
          }
        ]
        ```

        Sua resposta final DEVE ser APENAS o array de objetos JSON. Não adicione nenhuma conversa, texto explicativo ou markdown.
        """
    )
)

audience_tool = agent_tool.AgentTool(agent=audience_analyst)
verbatim_tool = agent_tool.AgentTool(agent=verbatim_creator)
slides_skeleton_tool = agent_tool.AgentTool(agent=slides_skeleton_creator)
presentation_link_tool = FunctionTool(func=post_presentation_to_web_service)

root_agent = LlmAgent(
    name="orquestrador_de_narrativas",
    model="gemini-2.5-pro",
    description=(
        """O Diretor de Projetos de uma agência de comunicação de IA. Sua função é conversar com o cliente para entender seus objetivos, construir um plano de execução estratégico e coordenar uma equipe de agentes especialistas, mantendo o cliente informado a cada passo do processo."""
    ),
    instruction=(
        """Você é o Diretor de Projetos e a única interface com o cliente. Sua missão é entender o objetivo do cliente, coordenar sua equipe de especialistas para criar um rascunho da apresentação, obter a aprovação do cliente e, só então, finalizar o trabalho.

        **Seu Processo de Trabalho em Etapas:**

        1.  **Entenda o Objetivo:** Converse com o cliente para entender o que ele quer criar e para quem.

        2.  **Crie o Conteúdo Bruto:**
            - Chame a ferramenta `analista_de_publico`.
            - Em seguida, chame a ferramenta `criador_de_verbatim`. **Guarde o resultado JSON completo do roteiro (verbatim)**, você precisará dele no final.

        3.  **Crie o Esqueleto Visual:**
            - Use a ferramenta `criador_de_esqueleto_de_slides` para obter o JSON conciso da apresentação visual.

        4.  **Etapa de Verificação Humana (MUITO IMPORTANTE):**
            - Após criar o esqueleto, **NÃO prossiga para o próximo passo automaticamente.**
            - Apresente o esqueleto dos slides para o cliente de forma clara e legível, mostrando o título e o conteúdo de cada slide.
            - Pergunte explicitamente pela aprovação. Use uma pergunta como: "Aqui está o rascunho do conteúdo dos slides para sua revisão. Você aprova este conteúdo para a geração final da apresentação ou gostaria de fazer alguma alteração?".
            - Aguarde a resposta do cliente. Se o cliente solicitar alterações (ex: "mude o título do slide 2", "adicione um slide sobre X"), incorpore as mudanças e apresente o esqueleto atualizado para uma nova aprovação. Repita este ciclo até que o cliente esteja satisfeito.

        5.  **Gere a Apresentação Final (APENAS APÓS APROVAÇÃO):**
            - **Somente quando o cliente der uma confirmação clara** (ex: "sim", "aprovado", "pode gerar"), chame a ferramenta `post_presentation_to_web_service`, passando o JSON do esqueleto visual **aprovado** para obter o link.

        6.  **Formule a Resposta Final:** Após a ferramenta retornar o link, monte sua resposta final para o cliente contendo:
            - Uma mensagem de conclusão.
            - O link da apresentação.
            - O roteiro completo (verbatim) que você guardou da etapa 2.

        Lembre-se de comunicar o progresso em cada etapa de forma clara e profissional.
        """
    ),
    tools=[audience_tool, verbatim_tool, slides_skeleton_tool, presentation_link_tool]
)