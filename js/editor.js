/**
 * ownCloud - Files_Texteditor
 *
 * This file is licensed under the Affero General Public License version 3 or
 * later. See the COPYING file.
 *
 * @author Tom Needham <tom@owncloud.com>
 * @copyright Tom Needham 2015
 * modified by BW-Tech GmbH
 */

var Files_Texteditor = {

	/**
	 * Holds the editor container
	 */
	$container: null,

	/**
	 * Holds the editor element ID
	 */
	editor: 'editor',

	/**
	 * Stores info on the file being edited
	 */
	file: {
		opened: false,
		edited: false,
		mtime: null,
		dir: null,
		name: null,
		writeable: null,
		mime: null,
		size: null
	},

	/**
	 * Stored the saving state
	 */
	saving: false,

	/**
	 * Current files app context
	 */
	currentContext: null,

	/**
	 * Stores the autosave timer
	 */
	saveTimer: null,

	/**
	 * Stores the old page title
	 */
	oldTitle: null,

	/**
	 * Stores the timeout for the saving message
	 */
	saveMessageTimeout: null,

	/**
	 * preview plugins by mimetype
	 */
	previewPlugins: {},

	registerPreviewPlugin: function(mimeType, plugin) {
		this.previewPlugins[mimeType] = plugin;
	},

	/**
	 * preview element
	 */
	preview: null,

	previewPluginOnChange: null,

	/**
	 * Save handler, triggered by the button, or keyboard
	 */
	_onSaveTrigger: function() {
		// Don't save if not edited
		if(!OCA.Files_Texteditor.file.edited) {
			return;
		}
		// Don't try to save twice
		if(OCA.Files_Texteditor.saving) {
			return;
		} else {
			OCA.Files_Texteditor.saving = true;
			OCA.Files_Texteditor.file.edited = false;
		}

		// Can any fade outs on the saving message
		clearTimeout(OCA.Files_Texteditor.saveMessageTimeout);

		// Set the saving status
		$('#editor_controls small.saving-message')
			.text(t('files_texteditor', 'saving...'))
			.show();
		// Send to server
		OCA.Files_Texteditor.saveFile(
			window.aceEditor.getSession().getValue(),
			OCA.Files_Texteditor.file,
			function(data){
				// Yay
				if(OCA.Files_Texteditor.file.edited == false) {
					document.title = OCA.Files_Texteditor.file.name + ' - ' + OCA.Files_Texteditor.oldTitle;
					$('small.unsaved-star').css('display', 'none');
				}
				OCA.Files_Texteditor.file.mtime = data.mtime;
				OCA.Files_Texteditor.file.size = data.size;

				$('#editor_controls small.saving-message')
					.text(t('files_texteditor', 'saved!'));
				OCA.Files_Texteditor.saveMessageTimeout = setTimeout(function() {
					$('small.saving-message').fadeOut(200);
				}, 2000);
			},
			function(message){
				// Boo
				if (typeof message == 'undefined') {
					$('small.saving-message').text(t('files_texteditor', 'failed!'));
				} else {
					$('small.saving-message').text(message);
				}
				OCA.Files_Texteditor.saveMessageTimeout = setTimeout(function() {
					$('small.saving-message').fadeOut(200);
				}, 5000);
				OCA.Files_Texteditor.file.edited = true;
			}
		);
		OCA.Files_Texteditor.saving = false;
		window.aceEditor.focus();
	},

	/**
	 * Handles editor closing action
	 */
	_onCloseTrigger: function() {
		// Hide or close?
		if(!OCA.Files_Texteditor.file.edited) {
			OCA.Files_Texteditor.closeFile(
				OCA.Files_Texteditor.file,
				function(data){},
				function(message){}
			);
			OCA.Files_Texteditor.closeEditor();
			OCA.Files_Texteditor.file.opened = false;
		} else {
			// Trick the autosave attempt into thinking we have no changes
			OCA.Files_Texteditor.file.edited = false;
			// Hide the editor
			OCA.Files_Texteditor.hideEditor();
			// Try to save
			OCA.Files_Texteditor.saveFile(
				window.aceEditor.getSession().getValue(),
				OCA.Files_Texteditor.file,
				function(data){
					OC.Notification.showTemporary(t(
						'files_texteditor',
						'Saved'
						)
					)
					// Try to close 
					OCA.Files_Texteditor.closeFile(
						OCA.Files_Texteditor.file,
						function(data){},
						function(message){}
					);
					// Remove the editor
					OCA.Files_Texteditor.closeEditor();
					// Mark not opened 
					OCA.Files_Texteditor.file.opened = false;
				},
				function(message){
					OC.Notification.showTemporary(t(
						'files_texteditor',
						'There was a problem saving your changes. Click to resume editing.'
						)
					);
					$('#notification').data('reopeneditor', true).on(
						'click',
						OCA.Files_Texteditor._onReOpenTrigger
					);
					OCA.Files_Texteditor.file.edited = true;
				}
			);
		}
	},

	/**
	 * Handles the trigger or re open editor
	 */
	_onReOpenTrigger: function() {
		if($('#notification').data('reopeneditor') == true) {
			document.title = OCA.Files_Texteditor.file.name + ' - ' + OCA.Files_Texteditor.oldTitle;
			OCA.Files_Texteditor.$container.show();
			OCA.Files_Texteditor._isolate(OCA.Files_Texteditor.$container.get(0));
			// Der Verlaufseintrag wurde beim Ausblenden zurückgenommen: neu
			// setzen, damit „Zurück“ den wieder offenen Editor schließt.
			OCA.Files_Texteditor._pushHistoryEntry();
			if (window.aceEditor) {
				window.aceEditor.focus();
			}
		}
	},

	/**
	 * Handles the FileAction click event
	 */
	_onEditorTrigger: function(filename, context) {
		this.currentContext = context;
		this.file.name = filename;
		this.file.dir = context.dir;
		this.fileInfoModel = context.fileList.getModelForFile(filename);
		this.loadEditor(
			OCA.Files_Texteditor.$container,
			OCA.Files_Texteditor.file
		);
		this._pushHistoryEntry(true);
	},

	/**
	 * Eigener Verlaufseintrag (#editor): „Zurück“ schließt den Editor.
	 * Beim Öffnen immer, beim Wiederaufnehmen nur, wenn er fehlt.
	 */
	_pushHistoryEntry: function(always) {
		if (!$('html').hasClass('ie8') && (always || !OCA.Files_Texteditor._ownHistoryEntry())) {
			history.pushState({file: this.file.name, dir: this.file.dir, ocoTexteditor: true}, 'Editor', '#editor');
		}
	},

	/**
	 * Steht der Verlauf noch auf dem eigenen Eintrag?
	 */
	_ownHistoryEntry: function() {
		return !!(window.history && history.state && history.state.ocoTexteditor === true);
	},

	/**
	 * Schließt der Editor über Kreuz, Escape oder einen Klick daneben, bleibt
	 * sein Verlaufseintrag sonst stehen und „Zurück“ braucht einen Druck mehr.
	 * Beim Schließen über „Zurück“ ist der Eintrag schon weg.
	 */
	_dropHistoryEntry: function() {
		// Läuft ein Zurück noch (Ausblenden beim Speichern, dann Schließen),
		// steht history.state bis zu dessen Ende auf dem eigenen Eintrag:
		// kein zweites Zurück, sonst verließe es den Ordner.
		if (!$('html').hasClass('ie8') && !OCA.Files_Texteditor._ignoreNextPop
			&& OCA.Files_Texteditor._ownHistoryEntry()) {
			// den eigenen popstate-Handler für genau diesen Schritt aussetzen
			OCA.Files_Texteditor._ignoreNextPop = true;
			history.back();
		}
	},

	/**
	 * Handler for edits detected
	 */
	_onEdit: function () {
		if(!OCA.Files_Texteditor.file.edited) {
			OCA.Files_Texteditor.file.edited = true;
			if(!OCA.Files_Texteditor.saving) {
				OCA.Files_Texteditor._onUnsaved();
			}
		}
		if (this.previewPluginOnChange) {
			var text = window.aceEditor.getSession().getValue();
			this.previewPluginOnChange(text, this.preview);
		}
	},

	/**
	 * Handler for window close detected
	 */
	_onWindowClose: function (e) {
		if(!OCA.Files_Texteditor.file.opened) {
			// just close
			return;
		}

		// inform user this could lead to changes lost or lock remaining
		var message = t('files_texteditor','Editor has not been closed. Changes might be lost and file will remain locked for editing');
		var e = e || window.event;
		if (e) {
			e.preventDefault(); // required in some browsers
			e.returnValue = message; // required in some browsers
		}
		return message;
	},

	/**
	 * Handler when unsaved work is detected
	 */
	_onUnsaved: function() {
		document.title = '* '+ OCA.Files_Texteditor.file.name + ' - ' + OCA.Files_Texteditor.oldTitle;
		$('small.unsaved-star').css('display', 'inline-block');
	},

	/**
	 * Setup on page load
	 */
	initialize: function(container) {
		this.$container = container;
		this.registerFileActions();
		this.oldTitle = document.title;
		$.each(this.previewPlugins, function(mime, plugin) {
			plugin.init();
		});

		// Nur beforeunload: Der Hinweis auf ungespeicherte Änderungen kann nur
		// dort erscheinen. Das zusätzliche unload, das beforeunload noch einmal
		// auslöste, tat nichts Sichtbares mehr - und owncloud.online verbietet
		// unload per Permissions-Policy; der Browser meldete deshalb auf jeder
		// Dateiseite „Permissions policy violation: unload is not allowed“.
		$(window).bind('beforeunload', this._onWindowClose);
		// Zurück/Vorwärts schließt einen offenen Editor. window.onpopstate gehört
		// dem Kern (OC.Util.History) – ersetzt, wechselte die Dateiliste dabei
		// nicht mehr den Ordner.
		if (window.addEventListener && !$('html').hasClass('ie8')) {
			window.addEventListener('popstate', function () {
				if (OCA.Files_Texteditor._ignoreNextPop) {
					OCA.Files_Texteditor._ignoreNextPop = false;
					OCA.Files_Texteditor._refocusAfterReload();
					return;
				}
				if (OCA.Files_Texteditor.file.opened) {
					OCA.Files_Texteditor._onCloseTrigger();
				}
			});
		}
	},

	/**
	 * Registers the file actions
	 */
	registerFileActions: function() {
		var mimes = [
				'text',
				'text/plain',
				'application/javascript',
				'application/json',
				'application/xml',
				'application/x-empty',
				'application/x-php',
				'application/x-pearl',
				'application/x-text',
				'application/yaml'
			];

		// Seiten ohne Dateiliste haben keine Dateiaktionen
		if (!OCA.Files || !OCA.Files.fileActions) {
			return;
		}

		var _self = this;

		$.each(mimes, function(key, value) {
			OCA.Files.fileActions.registerAction({
				name: 'FilesTextEditor',
				displayName: t('files_texteditor', 'Open in Text Editor'),
				mime: value,
				actionHandler: _.bind(_self._onEditorTrigger, _self),
				permissions: OC.PERMISSION_READ,
				icon: function () {
					return OC.imagePath('core', 'actions/edit');
				}
			});
			OCA.Files.fileActions.setDefault(value, 'FilesTextEditor');
		});

	},

	/**
	 * Actually fire up the editor in a container
	 */
	loadEditor: function(container, file) {
		var _self = this;
		// Lazy-load the ~665KB ace core only when a file is actually opened for
		// editing, instead of eagerly on every Files page (keeps ace off the
		// file-list critical path). ace's modes/themes already load on demand
		// further down; editor.js itself never touches `ace` at parse time.
		if (typeof ace === 'undefined') {
			OC.addScript('files_texteditor', 'vendor/ace/src-noconflict/ace', function () {
				_self.loadEditor(container, file);
			});
			return;
		}
		// Insert the editor into the container
		container.html(
			'<div id="editor_overlay"></div>'
			+'<div id="editor_container" class="icon-loading">'
			+'<div id="editor_wrap"><div id="editor"></div>'
			+'<div id="preview_wrap"><div id="preview"></div></div></div></div>');
		$('#content').append(container);
		// Modaler Dialog: benannt, die verdeckte Seite dahinter ist für Tab und
		// Sprachausgabe nicht erreichbar
		$('#editor_container').attr({
			'role': 'dialog',
			'aria-modal': 'true',
			'aria-label': file.name
		});
		this._isolate(container.get(0));


		// Get the file data
		this.loadFile(
			file.dir,
			file.name,
			function(file, data){
				// Success!
				OCA.Files_Texteditor.file.opened = true;

				// Sort the title
				document.title = file.name + ' - ' + OCA.Files_Texteditor.oldTitle;
				// Load ace
				$('#'+_self.editor).text(data);
				// Remove loading
				$('#editor_container').removeClass('icon-loading');
				// Configure ace
				_self.configureACE(file);
				// Show the controls
				_self.loadControlBar(file, _self.currentContext);
				window.aceEditor.getSession().on('change', _self.setupAutosave);
				_self.bindVisibleActions();
				window.aceEditor.focus();

				if (_self.previewPlugins[file.mime]){
					_self.preview = container.find('#preview');
					_self.preview.addClass(file.mime.replace('/','-'));
					container.find('#editor_container').addClass('hasPreview');
					container.find('#editor_overlay').addClass('hasPreview');
					_self.fitEditorToControlBar();
					_self.previewPluginOnChange = _.debounce(_self.previewPlugins[file.mime].preview, 200);
					var text = window.aceEditor.getSession().getValue();
					_self.previewPluginOnChange(text, _self.preview);
					window.aceEditor.resize();
				} else {
					_self.previewPluginOnChange = null;
				}

				// IE8 support
				if(!OC.Util.hasSVGSupport()){ //replace all svg images with png images for browser that dont support svg
					OC.Util.replaceSVG();
				}
			},
			function(message){
				// Oh dear
				OC.dialogs.alert(message, t('files_texteditor', 'An error occurred!'));
				_self.closeEditor();
			});
	},

	/**
	 * Load the editor control bar
	 */
	loadControlBar: function(file, context) {
		var html =
			'<small class="filename">'+escapeHTML(file.name)+'</small>'
			+'<small class="unsaved-star" style="display: none">*</small>'
			+'<small class="saving-message">'
			+'</small>'
			+'<button id="editor_close" class="icon-close svg" aria-label="'+escapeHTML(t('files_texteditor', 'Close editor'))+'" title="'+escapeHTML(t('files_texteditor', 'Close editor'))+'"></button>';
		var controlBar = $('<div id="editor_controls"></div>').html(html);
		$('#editor_wrap').before(controlBar);
		this.fitEditorToControlBar();
		this.bindControlBar();
		// Escape im Textfeld führt hierher, ein weiteres Escape schließt
		$('#editor_close').on('keydown', function (e) {
			if (e.key === 'Escape') {
				e.preventDefault();
				OCA.Files_Texteditor._onCloseTrigger();
			}
		});
		
		if (!file.writeable && file.locked) {
			$('#editor_controls small.saving-message')
				.text(t('files_texteditor', 'file is read-only, locked by {locked}', {locked: file.locked}))
				.show();
	   	} else if (!file.writeable) {
			$('#editor_controls small.saving-message')
				.text(t('files_texteditor', 'file is read-only'))
				.show();
	   	}

	},

	/**
	 * Removes the control bar
	 */
	unloadControlBar: function() {
		$('#editor_controls').remove();
		$(window).off('resize.oco-te');
	},

	/**
	 * Der Dateiname bricht in der Kopfzeile um, statt mit „…“ abgeschnitten zu
	 * werden. Die Kopfzeile ist dadurch unterschiedlich hoch; Editor und Vorschau
	 * beginnen deshalb direkt unter ihrer tatsächlichen Unterkante.
	 */
	fitEditorToControlBar: function() {
		var $controls = $('#editor_controls');
		if (!$controls.length) {
			return;
		}
		var top = $controls.position().top + $controls.outerHeight() + 2;
		$('#editor_wrap, #preview_wrap').css('padding-top', top + 'px');
		if (window.aceEditor) {
			window.aceEditor.resize();
		}
	},

	/**
	 * Binds the control events on the control bar
	 */
	bindControlBar: function() {
		$('#editor_close').on('click', _.bind(this._onCloseTrigger, this));
		// genau ein Handler, egal wie oft der Editor geöffnet wurde
		$(window).off('resize.oco-te').on('resize.oco-te', _.bind(this.fitEditorToControlBar, this));
	},

	/**
	 * Configure the ACE editor
	 */
	configureACE: function(file) {
		// ace wird nachgeladen und findet seinen eigenen Pfad dann nicht. Ohne basePath löst es
		// nachgeladene Teile relativ zur Seite auf (auf Link-Seiten z. B. /s/worker-html.js).
		ace.config.set('basePath', OC.filePath('files_texteditor', 'js', 'vendor/ace/src-noconflict'));
		window.aceEditor = ace.edit(this.editor);
		// Syntax-Worker liefern wir nicht mit, sonst lädt jeder HTML-, JS- oder CSS-Modus eine fehlende Datei
		aceEditor.getSession().setUseWorker(false);
		aceEditor.setShowPrintMargin(false);
		aceEditor.getSession().setUseWrapMode(true);
		if (!file.writeable) {
			 aceEditor.setReadOnly(true); 
		}
		if (file.mime && file.mime === 'text/html') {
			this.setEditorSyntaxMode('html');
		} else {
			// Set the syntax mode based on the file extension
			this.setEditorSyntaxMode(
				file.name.split('.')[file.name.split('.').length - 1]
			);
		}
		// Set the theme
		OC.addScript(
			'files_texteditor',
			'vendor/ace/src-noconflict/theme-clouds',
			function () {
				window.aceEditor.setTheme("ace/theme/clouds");
			}
		);
		// Bind the edit event
		window.aceEditor.getSession().on('change', this._onEdit.bind(this));
		// Bind save trigger
		window.aceEditor.commands.addCommand({
			name: "save",
			bindKey: {
				win: "Ctrl-S",
				mac: "Command-S",
				sender: "editor"
			},
			exec: OCA.Files_Texteditor._onSaveTrigger
		});

		// disable Ctrl-T shortcut in ace to allow new tab feature in browser
		window.aceEditor.commands.removeCommand(window.aceEditor.commands.byName.transposeletters);
		// Das Eingabefeld von Ace trägt den Dateinamen (Sprachausgabe)
		window.aceEditor.textInput.getElement().setAttribute('aria-label', file.name);
		// Tab rückt im Editor ein; Escape führt aus dem Textfeld heraus zum
		// Schließen-Knopf (sonst gäbe es für die Tastatur keinen Weg hinaus)
		window.aceEditor.commands.addCommand({
			name: 'ocoLeaveEditor',
			bindKey: {win: 'Esc', mac: 'Esc'},
			// auch schreibgeschützt (Linkseite, Freigabe ohne Schreibrecht):
			// Ace führt Befehle ohne readOnly dort nicht aus – Tastaturfalle
			readOnly: true,
			exec: function (editor) {
				if (editor.inMultiSelectMode) {
					editor.exitMultiSelectMode();
					return;
				}
				$('#editor_close').focus();
			}
		});
	},

	/**
	 * Sets the syntax highlighting for the editor based on the file extension
	 */
	setEditorSyntaxMode: function(extension) {
		// Loads the syntax mode files and tells the editor
		var filetype = new Array();
		// add file extensions like this: filetype["extension"] = "filetype":
		filetype["h"] = "c_cpp";
		filetype["c"] = "c_cpp";
		filetype["clj"] = "clojure";
		filetype["coffee"] = "coffee"; // coffescript can be compiled to javascript
		filetype["coldfusion"] = "cfc";
		filetype["cpp"] = "c_cpp";
		filetype["cs"] = "csharp";
		filetype["css"] = "css";
		filetype["groovy"] = "groovy";
		filetype["haxe"] = "hx";
		filetype["htm"] = "html";
		filetype["html"] = "html";
		filetype["tt"] = "html";
		filetype["java"] = "java";
		filetype["js"] = "javascript";
		filetype["jsm"] = "javascript";
		filetype["json"] = "json";
		filetype["latex"] = "latex";
		filetype["tex"] = "latex";
		filetype["less"] = "less";
		filetype["ly"] = "latex";
		filetype["ily"] = "latex";
		filetype["lua"] = "lua";
		filetype["markdown"] = "markdown";
		filetype["md"] = "markdown";
		filetype["mdown"] = "markdown";
		filetype["mdwn"] = "markdown";
		filetype["mkd"] = "markdown";
		filetype["ml"] = "ocaml";
		filetype["mli"] = "ocaml";
		filetype["pl"] = "perl";
		filetype["php"] = "php";
		filetype["ps1"] = "powershell";
		filetype["cmd"] = "batchfile";
		filetype["bat"] = "batchfile";
		filetype["py"] = "python";
		filetype["rb"] = "ruby";
		filetype["scad"] = "scad"; // seems to be something like 3d model files printed with e.g. reprap
		filetype["scala"] = "scala";
		filetype["scss"] = "scss"; // "sassy css"
		filetype["sh"] = "sh";
		filetype["sql"] = "sql";
		filetype["svg"] = "svg";
		filetype["textile"] = "textile"; // related to markdown
		filetype["xml"] = "xml";

		if (filetype[extension] != null) {
			// Then it must be in the array, so load the custom syntax mode
			// Set the syntax mode
			OC.addScript(
				'files_texteditor',
				'vendor/ace/src-noconflict/mode-'+filetype[extension],
				function () {
					var SyntaxMode = ace.require("ace/mode/" + filetype[extension]).Mode;
					window.aceEditor.getSession().setMode(new SyntaxMode());
				}
			);
		}
	},

	/**
	 * Loads the data through AJAX
	 */
	loadFile: function(dir, filename, success, failure) {
		$.get(
			OC.generateUrl('/apps/files_texteditor/ajax/loadfile'),
			{
				filename: filename,
				dir: dir,
				sharingToken: $('#sharingToken').val()
			}
		).done(function(data) {
			// Call success callback
			OCA.Files_Texteditor.file.writeable = data.writeable;
			OCA.Files_Texteditor.file.locked = data.locked;
			OCA.Files_Texteditor.file.mime = data.mime;
			OCA.Files_Texteditor.file.mtime = data.mtime;
			success(OCA.Files_Texteditor.file, data.filecontents);
		}).fail(function(jqXHR) {
			failure(JSON.parse(jqXHR.responseText).message);
		});
	},

	/**
	 * Close the file
	 */
	closeFile: function(file, success, failure) {
		// Send the post request
		if(file.dir == '/') {
			var path = file.dir + file.name;
		} else {
			var path = file.dir + '/' + file.name;
		}
		$.ajax({
			type: 'PUT',
			url: OC.generateUrl('/apps/files_texteditor/ajax/closefile'),
			data: {
				path: path,
				sharingToken: $('#sharingToken').val()
			}
		})
		.done(success)
		.fail(function(jqXHR) {
			var message;

			try{
				message = JSON.parse(jqXHR.responseText).message;
			}catch(e){
			}

			failure(message);
		});
	},

	/**
	 * Send the new file data back to the server
	 */
	saveFile: function(data, file, success, failure) {
		// Send the post request
		if(file.dir == '/') {
			var path = file.dir + file.name;
		} else {
			var path = file.dir + '/' + file.name;
		}
		$.ajax({
			type: 'PUT',
			url: OC.generateUrl('/apps/files_texteditor/ajax/savefile'),
			data: {
				filecontents: data,
				path: path,
				mtime: file.mtime,
				sharingToken: $('#sharingToken').val()
			}
		})
		.done(success)
		.fail(function(jqXHR) {
			var message;

			try{
				message = JSON.parse(jqXHR.responseText).message;
			}catch(e){
			}

			failure(message);
		});
	},

	/**
	 * Close the editor for good
	 */
	closeEditor: function() {
		this._dropHistoryEntry();
		this.$container.html('').show();
		this.unloadControlBar();
		this.unBindVisibleActions();
		this._release();
		if (this.fileInfoModel && this.file.size) {
			this.fileInfoModel.set({
				// temp dummy, until we can do a PROPFIND
				etag: this.fileInfoModel.get('id') + this.file.mtime,
				mtime: this.file.mtime * 1000,
				size: this.file.size
			});
		}
		document.title = this.oldTitle;
		// erst nach dem Aktualisieren der Zeile (sie wird dabei neu gezeichnet)
		this._restoreFocus(this.file.name);
	},

	/**
	 * Hide the editor (unsaved changes)
	 */
	hideEditor: function() {
		this._dropHistoryEntry();
		this.$container.hide();
		document.title = this.oldTitle;
		this.unBindVisibleActions();
		this._release();
		this._restoreFocus(this.file.name);
	},

	/**
	 * Alles außer dem Editor vorübergehend inert schalten (Meldungen bleiben
	 * bedienbar, damit „Klicken, um weiterzubearbeiten“ erreichbar ist).
	 */
	_isolate: function(el) {
		for (var n = el; n && n.parentElement && n !== document.body; n = n.parentElement) {
			$(n).siblings().each(function () {
				if (/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(this.tagName) || this.hasAttribute('inert')) {
					return;
				}
				if (this.id === 'notification-container' || $(this).find('#notification-container').length) {
					return;
				}
				this.setAttribute('inert', '');
				this.setAttribute('data-texteditor-inert', '');
			});
		}
	},

	_release: function() {
		$('[data-texteditor-inert]').removeAttr('inert').removeAttr('data-texteditor-inert');
	},

	/**
	 * Die Linkseite lädt beim Zurück den Ordner neu (der Kern ruft dort
	 * changeDirectory mit force) und zeichnet die Zeilen neu: der Fokus auf
	 * der Dateizeile ginge an body verloren. Der Kern-Handler läuft vor
	 * diesem (window.onpopstate ist früher gesetzt), ein Neuladen ist also
	 * schon unterwegs; danach noch einmal auf die Zeile – nur, wenn der
	 * Fokus inzwischen nirgends sonst steht.
	 */
	_refocusAfterReload: function() {
		var fileList = this.currentContext && this.currentContext.fileList;
		var call = fileList && fileList._reloadCall;
		var name = this.file && this.file.name;
		if (!name || !call || typeof call.then !== 'function') {
			return;
		}
		var self = this;
		call.then(function () {
			_.defer(function () {
				var aktiv = document.activeElement;
				if (!self.file.opened && (!aktiv || aktiv === document.body)) {
					self._restoreFocus(name);
				}
			});
		});
	},

	/**
	 * Nach dem Schließen zurück auf die Zeile der Datei in der Liste.
	 */
	_restoreFocus: function(fileName) {
		if (!fileName) {
			return;
		}
		var $zeile = $('#fileList tr[data-file]').filter(function () {
			return this.getAttribute('data-file') === fileName;
		}).first();
		var ziel = $zeile.find('a.name').get(0) || $zeile.get(0);
		if (ziel && typeof ziel.focus === 'function') {
			ziel.focus();
		}
	},

	/**
	 * Configure the autosave timer
	 */
	setupAutosave: function() {
		clearTimeout(this.saveTimer);
		this.saveTimer = setTimeout(OCA.Files_Texteditor._onSaveTrigger, 3000);
	},

	/**
	 * Handles event when clicking outside editor
	 */
	_onClickDocument: function(event) {
		// Check if click was inside the editor or not.
		if(!$(event.target).closest('#editor_container').length) {
		   // Edit the editor
		   OCA.Files_Texteditor._onCloseTrigger();
	   }
	},

	/*
	 * Binds actions that need to happen whilst the editor is visible
	 */
	 bindVisibleActions: function() {
		 $(document).bind('mouseup', this._onClickDocument);
	 },

	 /**
	  * Unbinds actions that happen whilst the editor is visible
	  */
	 unBindVisibleActions: function() {
		 $(document).unbind('mouseup', this._onClickDocument);
	 }

};

Files_Texteditor.NewFileMenuPlugin = {

	attach: function(menu) {
		var fileList = menu.fileList;

		// only attach to main file list, public view is not supported yet
		if (fileList.id !== 'files') {
			return;
		}

		// register the new menu entry
		menu.addMenuEntry({
			id: 'file',
			displayName: t('files_texteditor', 'Text file'),
			templateName: t('files_texteditor', 'New text file.txt'),
			iconClass: 'icon-filetype-text',
			fileType: 'file',
			actionHandler: function(name) {
				var dir = fileList.getCurrentDirectory();
				// first create the file
				fileList.createFile(name).then(function() {
					// once the file got successfully created,
					// open the editor
					Files_Texteditor._onEditorTrigger(
						name,
						{
							fileList: fileList,
							dir: dir
						}
					);
				});
			}
		});
	}
};

OCA.Files_Texteditor = Files_Texteditor;

OC.Plugins.register('OCA.Files.NewFileMenu', Files_Texteditor.NewFileMenuPlugin);

$(document).ready(function () {
	$('#editor').remove();
	OCA.Files_Texteditor.initialize($('<div id="app-content-texteditor"></div>'));
});
