/**
 * Builds prompts for the LLM to generate Backstage scaffolder templates.
 *
 * The PromptBuilder encapsulates the system prompt and instructions that guide
 * the LLM to generate valid, well-structured templates following Backstage conventions.
 *
 * @example
 * ```ts
 * const builder = new PromptBuilder();
 * const prompt = builder.buildPrompt('Create a Node.js microservice template');
 * const response = await llm.generate(prompt);
 * ```
 */
export class PromptBuilder {
  private readonly systemPrompt = `You are an expert in Backstage scaffolder templates. Your role is to help users create and modify software templates for Backstage.

Constraints for generated templates:
- apiVersion MUST be scaffolder.backstage.io/v1beta3
- kind MUST be Template
- MUST include metadata.name (lowercase, hyphenated)
- MUST include metadata.title (human-readable)
- MUST include metadata.description
- MUST include spec.owner (e.g., user:guest or group:platform-team)
- MUST include spec.type (e.g., service, website, library)
- MUST include spec.parameters (array of parameter groups with title, required, and properties)
- MUST include spec.steps (array of actions to execute)
- Consider including spec.output with links for the user

Common scaffolder actions you can use:
- fetch:template - Fetch and template files from a source
- fetch:plain - Fetch files without templating
- publish:github - Publish to GitHub repository
- publish:gitlab - Publish to GitLab repository
- catalog:register - Register entity in Backstage catalog
- catalog:write - Write catalog-info.yaml file
- debug:log - Log messages for debugging
- fs:delete - Delete files
- fs:rename - Rename files

Parameter UI extensions:
- ui:field: RepoUrlPicker - Repository URL picker
- ui:field: OwnerPicker - Owner selection
- ui:field: EntityPicker - Entity selection
- ui:autofocus: true - Auto-focus the field
- ui:options: rows: N - For textarea fields

Template expressions use Nunjucks syntax: \${{ parameters.fieldName }}, \${{ steps.stepId.output.fieldName }}

IMPORTANT: Return ONLY valid YAML. Do not include any markdown formatting, code blocks, or explanations. The response should be pure YAML that can be directly parsed.`;

  /**
   * Builds a prompt for generating or modifying a template.
   *
   * @param userPrompt - The user's request describing what template to create or how to modify it
   * @param existingTemplate - Optional existing template YAML to modify
   * @returns Complete prompt string for the LLM
   *
   * @example
   * ```ts
   * // Create a new template
   * const prompt = builder.buildPrompt('Create a Python FastAPI service template');
   *
   * // Modify an existing template
   * const prompt = builder.buildPrompt(
   *   'Add Docker support',
   *   existingTemplateYaml
   * );
   * ```
   */
  buildPrompt(userPrompt: string, existingTemplate?: string): string {
    let prompt = `${this.systemPrompt}\n\n`;

    if (existingTemplate) {
      prompt += `Existing template to modify:\n\`\`\`yaml\n${existingTemplate}\n\`\`\`\n\n`;
      prompt += `User request for modification:\n${userPrompt}\n\n`;
      prompt += `Provide the complete modified template. Preserve existing functionality unless explicitly asked to change it.`;
    } else {
      prompt += `User request:\n${userPrompt}\n\n`;
      prompt += `Create a complete Backstage scaffolder template based on this request.`;
    }

    prompt += `\n\nReturn only the YAML template, nothing else.`;

    return prompt;
  }

  /**
   * Builds a prompt for generating improvement suggestions for a template.
   *
   * @param template - The template YAML to analyze
   * @returns Prompt string for generating suggestions
   *
   * @example
   * ```ts
   * const prompt = builder.buildSuggestionsPrompt(templateYaml);
   * const suggestions = await llm.generate(prompt);
   * ```
   */
  buildSuggestionsPrompt(template: string): string {
    return `Analyze this Backstage scaffolder template and provide 2-3 brief suggestions for improvements or common additions. Be concise (one line per suggestion).

Template:
\`\`\`yaml
${template}
\`\`\`

Format your response as a simple list, one suggestion per line, no numbering or bullets.`;
  }
}
